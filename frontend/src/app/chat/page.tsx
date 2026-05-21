"use client";

import { useEffect, useState } from "react";

import { api, API_BASE_URL } from "@/lib/api";
import { detectUserEmotion, type UserEmotion } from "@/lib/emotion";
import { ChatInput } from "@/components/chat/chat-input";
import { ChatSidebar } from "@/components/chat/chat-sidebar";
import { MessageList } from "@/components/chat/message-list";
import { SkillSelector } from "@/components/chat/skill-selector";
import { VrmViewer, type AvatarAnimationState } from "@/components/vrm/vrm-viewer";
import { useAuthStore } from "@/stores/auth-store";
import { useChatStore } from "@/stores/chat-store";
import type { Message, Session, SkillMode, VrmAsset } from "@/types";

export default function ChatPage() {
  const { token, hydrated, initializeAuth, logout } = useAuthStore();
  const {
    sessions,
    currentSession,
    messages,
    skills,
    vrmAssets,
    activeVrmAsset,
    isStreaming,
    setSessions,
    setCurrentSession,
    setMessages,
    addMessage,
    setSkills,
    setVrmAssets,
    setActiveVrmAsset,
    setIsStreaming,
  } = useChatStore();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [animationState, setAnimationState] = useState<AvatarAnimationState>("idle");
  const [userEmotion, setUserEmotion] = useState<UserEmotion>("relaxed");

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    if (!token) {
      setLoading(false);
      setError("");
      setSessions([]);
      setCurrentSession(null);
      setMessages([]);
      setSkills([]);
      setVrmAssets([]);
      setActiveVrmAsset(null);
      return;
    }

    const bootstrap = async () => {
      setLoading(true);
      setError("");

      try {
        const [sessionRes, skillRes, vrmRes] = await Promise.all([
          api.listSessions(),
          api.listSkills(),
          api.listVrmAssets(),
        ]);
        const sessionItems = sessionRes.items as Session[];
        const skillItems = skillRes as SkillMode[];
        const vrmItems = vrmRes as VrmAsset[];

        setSessions(sessionItems);
        setSkills(skillItems);
        setVrmAssets(vrmItems);
        setActiveVrmAsset(vrmItems.find((item) => item.is_default) || vrmItems[0] || null);

        if (sessionItems[0]) {
          setCurrentSession(sessionItems[0]);
          const messageRes = await api.getMessages(sessionItems[0].id);
          setMessages(messageRes.items as Message[]);
        } else {
          setCurrentSession(null);
          setMessages([]);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "加载聊天数据失败";
        setError(message);

        if (message.includes("登录已失效")) {
          logout();
        }
      } finally {
        setLoading(false);
      }
    };

    void bootstrap();
  }, [
    hydrated,
    token,
    logout,
    setActiveVrmAsset,
    setCurrentSession,
    setMessages,
    setSessions,
    setSkills,
    setVrmAssets,
  ]);

  const handleCreateSession = async () => {
    setError("");

    try {
      const session = (await api.createSession({ title: "New Chat", skill_mode: "default" })) as Session;
      setSessions([session, ...sessions]);
      setCurrentSession(session);
      setMessages([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "创建会话失败");
    }
  };

  const handleSelectSession = async (session: Session) => {
    setError("");
    setCurrentSession(session);

    try {
      const messageRes = await api.getMessages(session.id);
      setMessages(messageRes.items as Message[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载消息失败");
    }
  };

  const handleSend = async (content: string) => {
    if (!currentSession || !token) return;

    setError("");

    const emotion = detectUserEmotion(content);
    setUserEmotion(emotion);
    setAnimationState("thinking");

    const userMessage: Message = {
      id: crypto.randomUUID(),
      session_id: currentSession.id,
      role: "user",
      content,
      created_at: new Date().toISOString(),
    };
    addMessage(userMessage);
    setIsStreaming(true);

    const assistantId = crypto.randomUUID();
    addMessage({
      id: assistantId,
      session_id: currentSession.id,
      role: "assistant",
      content: "",
      created_at: new Date().toISOString(),
    });

    try {
      const response = await fetch(`${API_BASE_URL}/chat/${currentSession.id}/chat/stream`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ content, stream: true }),
      });

      if (!response.ok) {
        if (response.status === 401) {
          logout();
          throw new Error("登录已失效，请重新登录");
        }

        const responseText = await response.text();
        throw new Error(responseText || "发送消息失败");
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let streamFailed = false;

      if (!reader) {
        throw new Error("未收到流式响应");
      }

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const parts = buffer.split("\n\n");
        buffer = parts.pop() || "";

        for (const part of parts) {
          if (!part.startsWith("data: ")) continue;
          const payload = JSON.parse(part.slice(6)) as {
            chunk?: string;
            done?: boolean;
            error?: string;
            error_message?: string;
          };

          if (payload.error) {
            streamFailed = true;
            throw new Error(payload.error_message || "模型响应失败");
          }

          if (!payload.done && payload.chunk) {
            useChatStore.setState((state) => ({
              messages: state.messages.map((msg) =>
                msg.id === assistantId ? { ...msg, content: msg.content + payload.chunk } : msg
              ),
            }));
          }
        }
      }

      if (streamFailed) {
        useChatStore.setState((state) => ({
          messages: state.messages.filter((msg) => msg.id !== assistantId),
        }));
      }
    } catch (err) {
      useChatStore.setState((state) => ({
        messages: state.messages.filter((msg) => msg.id !== assistantId),
      }));
      setError(err instanceof Error ? err.message : "发送消息失败");
    } finally {
      setIsStreaming(false);
      const emotionToAnimation: Record<UserEmotion, AvatarAnimationState> = {
        blush: "blush",
        happy: "happy",
        sad: "sad",
        scolding: "surprised",
        relaxed: "idle",
      };
      setAnimationState(emotionToAnimation[emotion]);
    }
  };

  const handleSkillChange = async (mode: string) => {
    if (!currentSession) return;
    setError("");

    try {
      const updated = await api.updateSession(currentSession.id, { skill_mode: mode });
      setCurrentSession(updated);
      setSessions(sessions.map((s) => (s.id === updated.id ? updated : s)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "切换 skill mode 失败");
      throw err;
    }
  };

  if (!hydrated || loading) {
    return <main className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-300">加载中...</main>;
  }

  if (!token) {
    return <main className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-300">请先登录。</main>;
  }

  return (
    <main className="flex h-screen bg-slate-950 text-white">
      <ChatSidebar
        sessions={sessions}
        currentSessionId={currentSession?.id}
        onCreateSession={handleCreateSession}
        onSelectSession={handleSelectSession}
      />
      <section className="flex flex-1 flex-col border-l border-r border-slate-800">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div>
            <h1 className="text-xl font-semibold">{currentSession?.title || "请选择会话"}</h1>
            <p className="text-sm text-slate-400">支持多会话、流式响应、Skill 切换</p>
          </div>
          <SkillSelector skills={skills} currentSession={currentSession} onSkillChange={handleSkillChange} />
        </div>
        {error ? <div className="border-b border-red-900 bg-red-950/60 px-6 py-3 text-sm text-red-300">{error}</div> : null}
        <MessageList messages={messages} isStreaming={isStreaming} />
        <ChatInput onSend={handleSend} disabled={!currentSession || isStreaming} />
      </section>
      <aside className="w-[360px] border-l border-slate-800 bg-slate-925 p-4">
        <VrmViewer
          asset={activeVrmAsset}
          animationState={animationState}
          hasAssets={vrmAssets.length > 0}
        />
        {activeVrmAsset && (
          <p className="mt-2 text-center text-xs text-slate-500">用户情绪：{userEmotion}</p>
        )}
      </aside>
    </main>
  );
}
