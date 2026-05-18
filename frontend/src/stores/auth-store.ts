import { create } from "zustand";

import type { User } from "@/types";

const TOKEN_KEY = "psycho-chat-token";

type AuthState = {
  token: string | null;
  user: User | null;
  hydrated: boolean;
  initializeAuth: () => void;
  setToken: (token: string | null) => void;
  setUser: (user: User | null) => void;
  logout: () => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  hydrated: false,
  initializeAuth: () => {
    if (typeof window === "undefined") {
      return;
    }

    set({ token: localStorage.getItem(TOKEN_KEY), hydrated: true });
  },
  setToken: (token) => {
    if (typeof window !== "undefined") {
      if (token) {
        localStorage.setItem(TOKEN_KEY, token);
      } else {
        localStorage.removeItem(TOKEN_KEY);
      }
    }

    set({ token, hydrated: true });
  },
  setUser: (user) => set({ user }),
  logout: () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem(TOKEN_KEY);
    }

    set({ token: null, user: null, hydrated: true });
  },
}));
