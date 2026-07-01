import { useAuthStore } from "@/stores/auth-store";
import type { LLMConfig, LLMConfigUpdate, Message, Session, SkillMode, User, VrmAsset } from "@/types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";

type PaginatedResponse<T> = {
  items: T[];
  total: number;
  page: number;
  page_size: number;
};

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = typeof window !== "undefined" ? localStorage.getItem("psycho-chat-token") : null;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    const errorText = await response.text();

    if (response.status === 401) {
      useAuthStore.getState().logout();
      throw new Error("登录已失效，请重新登录");
    }

    throw new Error(errorText || "Request failed");
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

export const api = {
  register: (data: { username: string; email: string; password: string }) =>
    request<User>("/auth/register", { method: "POST", body: JSON.stringify(data) }),
  login: (data: { username: string; password: string }) =>
    request<{ access_token: string; token_type: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  me: () => request<User>("/auth/me"),
  listSessions: () => request<PaginatedResponse<Session>>("/sessions/"),
  createSession: (data: { title?: string; skill_mode?: string }) =>
    request<Session>("/sessions/", { method: "POST", body: JSON.stringify(data) }),
  getMessages: (sessionId: string) => request<PaginatedResponse<Message>>(`/sessions/${sessionId}/messages`),
  updateSession: (sessionId: string, payload: { title?: string; skill_mode?: string }) =>
    request<Session>(`/sessions/${sessionId}`, { method: "PATCH", body: JSON.stringify(payload) }),
  listSkills: () => request<SkillMode[]>("/skills/"),
  listVrmAssets: () => request<VrmAsset[]>("/vrm/assets"),
  getLLMConfig: () => request<LLMConfig>("/models/me"),
  updateLLMConfig: (data: LLMConfigUpdate) =>
    request<LLMConfig>("/models/me", { method: "PUT", body: JSON.stringify(data) }),
  resetLLMConfig: () => request<void>("/models/me", { method: "DELETE" }),
};

export { API_BASE_URL };
