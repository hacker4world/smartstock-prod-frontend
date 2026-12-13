import { create } from "zustand";
import { isAxiosError } from "axios";
import { Notification, NotificationType } from "@/hooks/useNotifications";
import { fetchUnseenNotifications } from "@/services/notifications.service";

interface NotificationState {
  notifications: Notification[];
  /** Unseen counters per type plus the `all` total. */
  unseenCountByType: Record<string, number>;
  unseenTotal: number;
  /** Account the current list belongs to (prevents leaking between users). */
  ownerId: number | null;

  // Actions
  setNotifications: (notifications: Notification[]) => void;
  addNotification: (notification: Notification) => void;
  markOneAsSeen: (id: number) => void;
  markTypesAsSeen: (types: string[]) => void;
  /** Fetch unseen notifications for the account and seed the store. */
  hydrateForAccount: (accountId: number) => Promise<void>;
  reset: () => void;
}

function computeUnseenCounts(
  notifications: Notification[],
): Record<string, number> {
  const counts: Record<string, number> = { all: 0 };
  for (const n of notifications) {
    if (!n.isSeen) {
      counts.all = (counts.all || 0) + 1;
      counts[n.type] = (counts[n.type] || 0) + 1;
    }
  }
  return counts;
}

function withDerivedState(notifications: Notification[]) {
  const unseenCountByType = computeUnseenCounts(notifications);
  return {
    notifications,
    unseenCountByType,
    unseenTotal: unseenCountByType.all ?? 0,
  };
}

// Prevents duplicate fetches when several layout instances mount at once.
let hydratingAccountId: number | null = null;
// Invalidates in-flight hydrations when the account changes or logs out.
let hydrationSequence = 0;

export const useNotificationStore = create<NotificationState>()((set, get) => ({
  notifications: [],
  unseenCountByType: {},
  unseenTotal: 0,
  ownerId: null,

  setNotifications: (notifications: Notification[]) =>
    set((state) => {
      // Seen is monotonic: a page fetch that raced a mark-as-seen call must
      // not resurrect a badge that was just cleared locally.
      const locallySeen = new Set(
        state.notifications.filter((n) => n.isSeen).map((n) => n.id),
      );
      return withDerivedState(
        notifications.map((n) =>
          locallySeen.has(n.id) ? { ...n, isSeen: true } : n,
        ),
      );
    }),

  addNotification: (notification: Notification) =>
    set((state) => {
      // Prevent duplicates (WebSocket may re-send)
      if (state.notifications.some((n) => n.id === notification.id)) {
        return state;
      }
      return withDerivedState([notification, ...state.notifications]);
    }),

  markOneAsSeen: (id: number) =>
    set((state) =>
      withDerivedState(
        state.notifications.map((n) =>
          n.id === id ? { ...n, isSeen: true } : n,
        ),
      ),
    ),

  markTypesAsSeen: (types: string[]) =>
    set((state) => {
      if (types.length === 0) return state;
      return withDerivedState(
        state.notifications.map((n) =>
          types.includes(n.type) && !n.isSeen ? { ...n, isSeen: true } : n,
        ),
      );
    }),

  hydrateForAccount: async (accountId: number) => {
    if (get().ownerId === accountId) return;
    if (hydratingAccountId === accountId) return;

    const requestId = ++hydrationSequence;
    hydratingAccountId = accountId;
    try {
      const response = await fetchUnseenNotifications();

      // The account changed or logged out while the request was in flight.
      if (requestId !== hydrationSequence) return;

      const rawItems = (response.data?.data?.items ?? []) as Array<
        Omit<Notification, "isSeen"> & { isSeen?: boolean }
      >;
      const unseen: Notification[] = rawItems.map((n) => ({
        ...n,
        isSeen: false,
      }));

      set((state) => {
        // Same account (e.g. the full feed already loaded before this
        // response) → merge instead of replacing history with the unseen
        // subset. A null owner also means nothing has been claimed yet.
        if (state.ownerId === accountId || state.ownerId === null) {
          const existingIds = new Set(state.notifications.map((n) => n.id));
          const merged = [
            ...unseen.filter((n) => !existingIds.has(n.id)),
            ...state.notifications,
          ].sort(
            (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
          );
          return { ...withDerivedState(merged), ownerId: accountId };
        }

        return { ...withDerivedState(unseen), ownerId: accountId };
      });
    } catch (error) {
      // The account may lack the VIEW_NOTIFICATION permission (403) or the
      // endpoint may be unavailable. Fail gracefully: no badges, and remember
      // the owner so every page mount does not re-trigger the same request.
      if (isAxiosError(error) && error.response?.status === 403) {
        if (requestId === hydrationSequence) {
          set({
            notifications: [],
            unseenCountByType: {},
            unseenTotal: 0,
            ownerId: accountId,
          });
        }
        return;
      }
      throw error;
    } finally {
      if (requestId === hydrationSequence) {
        hydratingAccountId = null;
      }
    }
  },

  reset: () => {
    hydrationSequence += 1;
    hydratingAccountId = null;
    set({
      notifications: [],
      unseenCountByType: {},
      unseenTotal: 0,
      ownerId: null,
    });
  },
}));
