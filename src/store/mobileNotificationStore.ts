import { create } from "zustand";
import { isAxiosError } from "axios";
import type { InboxNotification } from "@/models/notification.model";
import {
  clearAllMobileInboxNotifications,
  fetchMobileInboxNotifications,
  markAllMobileInboxNotificationsAsSeen,
  markMobileInboxNotificationAsSeen,
} from "@/services/mobile-notifications.service";

interface MobileNotificationState {
  allMobileNotifications: InboxNotification[];
  ownerId: number | null;
  isLoading: boolean;
  error: string | null;

  /** Fetch every mobile notification for the account. */
  hydrateAllForAccount: (
    accountId: number,
    options?: { force?: boolean },
  ) => Promise<void>;
  /** Force a fresh fetch of every mobile notification. */
  refreshAllForAccount: (accountId: number) => Promise<void>;
  /** Insert a realtime mobile notification received over WebSocket. */
  receiveNotification: (
    accountId: number,
    notification: InboxNotification,
  ) => boolean;
  markOneAsSeen: (id: number) => Promise<void>;
  markAllAsSeen: () => Promise<void>;
  clearAll: () => Promise<void>;
  reset: () => void;
}

let hydratingAccountId: number | null = null;
let requestSequence = 0;

function sortByDateDesc(items: InboxNotification[]): InboxNotification[] {
  return [...items].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );
}

function mergeAllNotifications(
  current: InboxNotification[],
  incoming: InboxNotification[],
): InboxNotification[] {
  const byNotificationId = new Map<number, InboxNotification>();
  for (const item of current) {
    byNotificationId.set(item.notificationId, item);
  }
  for (const item of incoming) {
    byNotificationId.set(item.notificationId, item);
  }
  return sortByDateDesc(Array.from(byNotificationId.values()));
}

export const useMobileNotificationStore = create<MobileNotificationState>()(
  (set, get) => {
    const loadAll = async (
      accountId: number,
      options: { force?: boolean } = {},
    ) => {
      if (!options.force) {
        if (get().ownerId === accountId && !get().error) return;
        if (hydratingAccountId === accountId) return;
      }

      const requestId = ++requestSequence;
      hydratingAccountId = accountId;
      const currentOwnerId = get().ownerId;
      set({
        ...(currentOwnerId !== null && currentOwnerId !== accountId
          ? { allMobileNotifications: [] }
          : {}),
        isLoading: true,
        error: null,
      });

      try {
        const response = await fetchMobileInboxNotifications();

        if (requestId !== requestSequence) return;

        const items = (response.data?.items ?? []).map((item) => ({
          ...item,
        }));

        set((state) => {
          const live =
            state.ownerId === accountId || state.ownerId === null
              ? state.allMobileNotifications
              : [];
          return {
            allMobileNotifications: mergeAllNotifications(live, items),
            ownerId: accountId,
            isLoading: false,
            error: null,
          };
        });
      } catch (error) {
        if (requestId !== requestSequence) return;

        if (isAxiosError(error) && error.response?.status === 403) {
          set({
            allMobileNotifications: [],
            ownerId: accountId,
            isLoading: false,
            error: null,
          });
          return;
        }

        set({
          isLoading: false,
          error: "Impossible de charger les notifications mobiles.",
        });
      } finally {
        if (requestId === requestSequence) {
          hydratingAccountId = null;
        }
      }
    };

    return {
      allMobileNotifications: [],
      ownerId: null,
      isLoading: false,
      error: null,

      hydrateAllForAccount: (accountId, options) => loadAll(accountId, options),

      refreshAllForAccount: (accountId) => loadAll(accountId, { force: true }),

      receiveNotification: (
        accountId: number,
        notification: InboxNotification,
      ) => {
        const state = get();
        if (state.ownerId !== null && state.ownerId !== accountId) {
          return false;
        }

        const alreadyPresent = state.allMobileNotifications.some(
          (item) =>
            item.id === notification.id ||
            item.notificationId === notification.notificationId,
        );
        if (alreadyPresent) return false;

        set({
          allMobileNotifications: sortByDateDesc([
            notification,
            ...state.allMobileNotifications,
          ]),
          ownerId: state.ownerId ?? accountId,
        });
        return true;
      },

      markOneAsSeen: async (id: number) => {
        const state = get();
        const target = state.allMobileNotifications.find(
          (notification) => notification.id === id,
        );
        if (!target || target.isSeen) return;

        const ownerIdAtStart = state.ownerId;
        const previous = state.allMobileNotifications;
        set({
          allMobileNotifications: previous.map((notification) =>
            notification.id === id
              ? { ...notification, isSeen: true }
              : notification,
          ),
        });

        try {
          await markMobileInboxNotificationAsSeen(id);
        } catch {
          set((current) => {
            if (current.ownerId !== ownerIdAtStart) return current;
            return { allMobileNotifications: previous };
          });
        }
      },

      markAllAsSeen: async () => {
        const state = get();
        const previous = state.allMobileNotifications;
        if (!previous.some((notification) => !notification.isSeen)) return;

        const ownerIdAtStart = state.ownerId;
        set({
          allMobileNotifications: previous.map((notification) =>
            notification.isSeen
              ? notification
              : { ...notification, isSeen: true },
          ),
        });

        try {
          await markAllMobileInboxNotificationsAsSeen();
        } catch {
          set((current) => {
            if (current.ownerId !== ownerIdAtStart) return current;
            return { allMobileNotifications: previous };
          });
        }
      },

      clearAll: async () => {
        const state = get();
        const previous = state.allMobileNotifications;
        if (previous.length === 0) return;

        const ownerIdAtStart = state.ownerId;
        set({ allMobileNotifications: [], error: null });

        try {
          await clearAllMobileInboxNotifications();
        } catch (error) {
          set((current) => {
            if (current.ownerId !== ownerIdAtStart) return current;
            return { allMobileNotifications: previous };
          });
          throw error;
        }
      },

      reset: () => {
        requestSequence += 1;
        hydratingAccountId = null;
        set({
          allMobileNotifications: [],
          ownerId: null,
          isLoading: false,
          error: null,
        });
      },
    };
  },
);
