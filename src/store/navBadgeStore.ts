import { create } from "zustand";
import { persist } from "zustand/middleware";
import { badgeRouteForType, isRouteWithin } from "@/lib/notificationBadges";

interface NavBadgeState {
  /** Counter per list-page route, e.g. { "/imports/pending": 3 } */
  badges: Record<string, number>;
  /** Account the persisted counters belong to (prevents leaking between users). */
  ownerId: number | null;
  /** Epoch ms of the last time a notification was accounted for. */
  lastSyncedAt: number | null;

  /** Called for every notification received over the WebSocket. */
  incrementForType: (type: string, receivedAt?: string) => void;
  /**
   * Adds counters for notifications received while the app was closed.
   * Only notifications newer than `lastSyncedAt` are considered, so old
   * unread rows are not resurrected on every refresh.
   */
  syncFromNotifications: (
    notifications: Array<{ type: string; isRead: boolean; date?: string }>,
  ) => void;
  /** Reset the counter(s) matching the page the user just opened. */
  clearForPath: (pathname: string) => void;
  /** Ensure the persisted counters belong to the logged-in account. */
  syncOwner: (accountId: number | null) => void;
  clearAll: () => void;
}

export const useNavBadgeStore = create<NavBadgeState>()(
  persist(
    (set, get) => ({
      badges: {},
      ownerId: null,
      lastSyncedAt: null,

      incrementForType: (type, receivedAt) => {
        const parsed = receivedAt ? new Date(receivedAt).getTime() : NaN;
        // Use the notification timestamp when available so a refresh cannot
        // count the same notification again because of clock skew.
        const syncedAt = Number.isFinite(parsed)
          ? Math.max(Date.now(), parsed)
          : Date.now();
        const route = badgeRouteForType(type);

        // No dedicated page, or already looking at it → no badge needed,
        // but still remember that this notification has been accounted for.
        if (!route || isRouteWithin(window.location.pathname, route)) {
          set({ lastSyncedAt: syncedAt });
          return;
        }

        set((state) => ({
          badges: {
            ...state.badges,
            [route]: (state.badges[route] ?? 0) + 1,
          },
          lastSyncedAt: syncedAt,
        }));
      },

      syncFromNotifications: (notifications) => {
        const state = get();
        const now = Date.now();

        // First run after this version: persisted counters may come from the
        // old "all unread history" sync. Drop them so stale Exports /
        // Notifications badges do not reappear, but still surface today's
        // event reminders for users who just logged in.
        const firstRun = state.lastSyncedAt == null;
        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);

        const since = firstRun
          ? startOfToday.getTime()
          : (state.lastSyncedAt as number);
        const additions: Record<string, number> = {};

        for (const notification of notifications) {
          if (notification.isRead) continue;

          const receivedAt = notification.date
            ? new Date(notification.date).getTime()
            : NaN;

          // Only notifications received since the last sync are "new".
          if (!Number.isFinite(receivedAt) || receivedAt <= since) continue;

          // On the first baseline load, only surface event reminders; other
          // types have no reliable "seen" marker and caused refresh noise.
          if (firstRun && notification.type !== "event-reminder") continue;

          const route = badgeRouteForType(notification.type);
          if (!route) continue;

          // Already looking at the page → no badge needed.
          if (isRouteWithin(window.location.pathname, route)) continue;

          additions[route] = (additions[route] ?? 0) + 1;
        }

        set((current) => {
          const badges = firstRun ? {} : { ...current.badges };
          for (const [route, count] of Object.entries(additions)) {
            badges[route] = (badges[route] ?? 0) + count;
          }
          return { badges, lastSyncedAt: now };
        });
      },

      clearForPath: (pathname) =>
        set((state) => {
          const next = { ...state.badges };
          let changed = false;

          for (const route of Object.keys(next)) {
            if (isRouteWithin(pathname, route)) {
              delete next[route];
              changed = true;
            }
          }

          return changed ? { badges: next } : state;
        }),

      syncOwner: (accountId) =>
        set((state) =>
          state.ownerId === accountId
            ? state
            : { ownerId: accountId, badges: {}, lastSyncedAt: null },
        ),

      clearAll: () => set({ badges: {} }),
    }),
    { name: "smartstock-nav-badges" },
  ),
);
