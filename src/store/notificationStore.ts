import { create } from "zustand";
import { Notification, NotificationType } from "@/hooks/useNotifications";

interface NotificationState {
  notifications: Notification[];
  unreadCountByType: Record<string, number>;

  // Actions
  setNotifications: (notifications: Notification[]) => void;
  addNotification: (notification: Notification) => void;
  markOneAsRead: (id: number) => void;
  markAllAsRead: (type: NotificationType) => void;
}

function computeUnreadCounts(
  notifications: Notification[],
): Record<string, number> {
  const counts: Record<string, number> = { all: 0 };
  for (const n of notifications) {
    if (!n.isRead) {
      counts.all = (counts.all || 0) + 1;
      counts[n.type] = (counts[n.type] || 0) + 1;
    }
  }
  return counts;
}

export const useNotificationStore = create<NotificationState>()((set) => ({
  notifications: [],
  unreadCountByType: {},

  setNotifications: (notifications: Notification[]) =>
    set({
      notifications,
      unreadCountByType: computeUnreadCounts(notifications),
    }),

  addNotification: (notification: Notification) =>
    set((state) => {
      // Prevent duplicates (WebSocket may re-send)
      if (state.notifications.some((n) => n.id === notification.id)) {
        return state;
      }
      const updated = [notification, ...state.notifications];
      return {
        notifications: updated,
        unreadCountByType: computeUnreadCounts(updated),
      };
    }),

  markOneAsRead: (id: number) =>
    set((state) => {
      const updated = state.notifications.map((n) =>
        n.id === id ? { ...n, isRead: true } : n,
      );
      return {
        notifications: updated,
        unreadCountByType: computeUnreadCounts(updated),
      };
    }),

  markAllAsRead: (type: NotificationType) =>
    set((state) => {
      const updated = state.notifications.map((n) =>
        n.type === type && !n.isRead ? { ...n, isRead: true } : n,
      );
      return {
        notifications: updated,
        unreadCountByType: computeUnreadCounts(updated),
      };
    }),
}));
