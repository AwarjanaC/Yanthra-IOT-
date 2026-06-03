import { create } from "zustand";
import api from "../lib/api";

type UserRole = "ADMIN" | "USER";

type User = {
  id: string;
  email: string;
  name?: string | null;
  role: UserRole;
};

type AuthState = {
  user: User | null;
  initializing: boolean;
  setUser: (user: User) => void;
  setInitialized: () => void;
  clearUser: () => void;
  logout: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  initializing: true,
  setUser: (user) => set({ user }),
  setInitialized: () => set({ initializing: false }),
  clearUser: () => set({ user: null }),
  logout: async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      set({ user: null });
    }
  },
}));
