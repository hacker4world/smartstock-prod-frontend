import { create } from "zustand";
import { persist } from "zustand/middleware";
import { badgeRouteForType, isRouteWithin } from "@/lib/notificationBadges";

interface NavBadgeState {
  /** Counter per list-page route, e.g. { "/imports/pending": 3 } */
  badges: Record<string, number>;
  /** Account the persisted counters belong to (prevents leaking between users). */
  ownerId: number | null;

  /** Called for every notification received over the WebSocket. */
  incrementForType: (type: string) => void;
  /** Reset the counter(s) matching the page the user just opened. */
  clearForPath: (pathname: string) => void;
  /** Ensure the persisted counters belong to the logged-in account. */
  syncOwner: (accountId: number | null) => void;
  clearAll: () => void;
}

export const useNavBadgeStore = create<NavBadgeState>()(
  persist(
    (set) => ({
      badges: {},
      ownerId: null,

      incrementForType: (type) => {
        const route = badgeRouteForType(type);
        if (!route) return;

        // Already looking at the page → no badge needed.
        if (isRouteWithin(window.location.pathname, route)) return;

        set((state) => ({
          badges: {
            ...state.badges,
            [route]: (state.badges[route] ?? 0) + 1,
          },
        }));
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
            : { ownerId: accountId, badges: {} },
        ),

      clearAll: () => set({ badges: {} }),
    }),
    { name: "smartstock-nav-badges" },
  ),
);
