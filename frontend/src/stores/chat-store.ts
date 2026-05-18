import { create } from "zustand";

import type { Message, Session, SkillMode, VrmAsset } from "@/types";

type ChatState = {
  sessions: Session[];
  currentSession: Session | null;
  messages: Message[];
  skills: SkillMode[];
  vrmAssets: VrmAsset[];
  activeVrmAsset: VrmAsset | null;
  isStreaming: boolean;
  setSessions: (sessions: Session[]) => void;
  setCurrentSession: (session: Session | null) => void;
  setMessages: (messages: Message[]) => void;
  addMessage: (message: Message) => void;
  setSkills: (skills: SkillMode[]) => void;
  setVrmAssets: (assets: VrmAsset[]) => void;
  setActiveVrmAsset: (asset: VrmAsset | null) => void;
  setIsStreaming: (isStreaming: boolean) => void;
};

export const useChatStore = create<ChatState>((set) => ({
  sessions: [],
  currentSession: null,
  messages: [],
  skills: [],
  vrmAssets: [],
  activeVrmAsset: null,
  isStreaming: false,
  setSessions: (sessions) => set({ sessions }),
  setCurrentSession: (currentSession) => set({ currentSession }),
  setMessages: (messages) => set({ messages }),
  addMessage: (message) => set((state) => ({ messages: [...state.messages, message] })),
  setSkills: (skills) => set({ skills }),
  setVrmAssets: (vrmAssets) => set({ vrmAssets }),
  setActiveVrmAsset: (activeVrmAsset) => set({ activeVrmAsset }),
  setIsStreaming: (isStreaming) => set({ isStreaming }),
}));
