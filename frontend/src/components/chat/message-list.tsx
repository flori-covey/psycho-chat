"use client";

import type { Message } from "@/types";

export function MessageList({ messages, isStreaming }: { messages: Message[]; isStreaming: boolean }) {
  return (
    <div className="flex-1 space-y-4 overflow-y-auto px-6 py-6">
      {messages.map((message) => (
        <div
          key={message.id}
          className={`max-w-3xl rounded-2xl px-4 py-3 ${
            message.role === "user"
              ? "ml-auto bg-blue-600 text-white"
              : "mr-auto bg-slate-800 text-slate-100"
          }`}
        >
          <div className="mb-1 text-xs uppercase tracking-wide text-slate-300">{message.role}</div>
          <div className="whitespace-pre-wrap leading-7">{message.content}</div>
        </div>
      ))}
      {isStreaming ? <div className="text-sm text-slate-400">模型正在流式输出...</div> : null}
    </div>
  );
}
