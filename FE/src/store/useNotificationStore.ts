import { create } from "zustand";
import api from "../lib/api";

type State = {
  unreadCount: number;
  fetchUnreadCount: () => Promise<void>;
  clearUnread: () => void;
};

export const useNotificationStore = create<State>((set) => ({
  unreadCount: 0,
  clearUnread: () => set({ unreadCount: 0 }),
  fetchUnreadCount: async () => {
    try {
      const res = await api.get<{ count: number }>("/api/notifications/unread-count");
      set({ unreadCount: res.data.count });
    } catch {}
  },
}));
