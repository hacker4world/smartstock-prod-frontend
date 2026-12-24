import { create } from "zustand";
import { isAxiosError } from "axios";
import type { InboxNotification } from "@/models/notification.model";
import {
  fetchUnseenNotifications,
  markAllInboxNotificationsAsSeen,
  markInboxNotificationAsSeen,
} from "@/services/notifications.service";

interface NotificationState {
  notifications: InboxNotification[];
  unseenTotal: number;
  /** Account the current unseen list belongs to (avoids leaking between users). */
  ownerId: number | null;
  isLoading: boolean;
  error: string | null;

  /** Fetch unseen notifications once per account (subsequent calls are no-ops). */
  hydrateForAccount: (accountId: number) => Promise<void>;
  /** Force a fresh fetch for the account (e.g. when opening the dropdown). */
  refreshForAccount: (accountId: number) => Promise<void>;
  markOneAsSeen: (id: number) => Promise<void>;
  markAllAsSeen: () => Promise<void>;
  reset: () => void;
}

// Prevents duplicate fetches when several components mount at once.
let hydratingAccountId: number | null = null;
// Invalidates in-flight requests when the account changes or logs out.
let requestSequence = 0;

export const useNotificationStore = create<NotificationState>()((set, get) => {
  const loadUnseen = async (
    accountId: number,
    options: { force?: boolean } = {},
  ) => {
    if (!options.force) {
      if (get().ownerId === accountId) return;
      if (hydratingAccountId === accountId) return;
    }

    const requestId = ++requestSequence;
    hydratingAccountId = accountId;
    const currentOwnerId = get().ownerId;
    set({
      // Never show the previous account's inbox while the new one loads.
      ...(currentOwnerId !== null && currentOwnerId !== accountId
        ? { notifications: [], unseenTotal: 0 }
        : {}),
      isLoading: true,
      error: null,
    });

    try {
      const response = await fetchUnseenNotifications();

      // The account changed or logged out while the request was in flight.
      if (requestId !== requestSequence) return;

      const items = (response.data?.items ?? []).map((item) => ({
        ...item,
        isSeen: false,
      }));

      set({
        notifications: items,
        unseenTotal: items.length,
        ownerId: accountId,
        isLoading: false,
        error: null,
      });
    } catch (error) {
      if (requestId !== requestSequence) return;

      // Account lacks RECEIVE_NOTIFICATIONS (403) or no inbox exists yet:
      // fail gracefully with no badge and remember the owner so pages do not
      // keep retrying the same request.
      if (isAxiosError(error) && error.response?.status === 403) {
        set({
          notifications: [],
          unseenTotal: 0,
          ownerId: accountId,
          isLoading: false,
          error: null,
        });
        return;
      }

      set({
        isLoading: false,
        error: "Impossible de charger les notifications.",
      });
    } finally {
      if (requestId === requestSequence) {
        hydratingAccountId = null;
      }
    }
  };

  return {
    notifications: [],
    unseenTotal: 0,
    ownerId: null,
    isLoading: false,
    error: null,

    hydrateForAccount: (accountId: number) => loadUnseen(accountId),

    refreshForAccount: (accountId: number) =>
      loadUnseen(accountId, { force: true }),

    markOneAsSeen: async (id: number) => {
      const previous = get().notifications;
      const target = previous.find((notification) => notification.id === id);
      if (!target) return;

      const remaining = previous.filter(
        (notification) => notification.id !== id,
      );
      set({
        notifications: remaining,
        unseenTotal: remaining.length,
      });

      try {
        await markInboxNotificationAsSeen(id);
      } catch {
        // Restore the item if the request failed and no fresher list replaced
        // the optimistic state in the meantime.
        set((state) => {
          if (
            state.ownerId === null ||
            state.notifications.some((notification) => notification.id === id)
          ) {
            return state;
          }
          const restored = [...state.notifications, target].sort(
            (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
          );
          return {
            notifications: restored,
            unseenTotal: restored.length,
          };
        });
      }
    },

    markAllAsSeen: async () => {
      const previous = get().notifications;
      if (previous.length === 0) return;

      set({ notifications: [], unseenTotal: 0 });

      try {
        await markAllInboxNotificationsAsSeen();
      } catch {
        set((state) => {
          if (
            state.ownerId === null ||
            state.notifications.length > 0
          ) {
            return state;
          }
          return {
            notifications: previous,
            unseenTotal: previous.length,
          };
        });
      }
    },

    reset: () => {
      requestSequence += 1;
      hydratingAccountId = null;
      set({
        notifications: [],
        unseenTotal: 0,
        ownerId: null,
        isLoading: false,
        error: null,
      });
    },
  };
});
