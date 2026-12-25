import { create } from "zustand";
import { isAxiosError } from "axios";
import type { InboxNotification } from "@/models/notification.model";
import {
  clearAllInboxNotifications,
  fetchAllNotifications,
  fetchUnseenNotifications,
  markAllInboxNotificationsAsSeen,
  markInboxNotificationAsSeen,
} from "@/services/notifications.service";

interface NotificationState {
  /** Unseen notifications only (bell dropdown and badge). */
  notifications: InboxNotification[];
  unseenTotal: number;
  /** Account the current unseen list belongs to (avoids leaking between users). */
  ownerId: number | null;
  isLoading: boolean;
  error: string | null;

  /** Every inbox notification including read ones (notifications page). */
  allNotifications: InboxNotification[];
  allOwnerId: number | null;
  isLoadingAll: boolean;
  allError: string | null;

  /** Fetch unseen notifications once per account (subsequent calls are no-ops). */
  hydrateForAccount: (accountId: number) => Promise<void>;
  /** Force a fresh fetch for the account (e.g. when opening the dropdown). */
  refreshForAccount: (accountId: number) => Promise<void>;
  /** Fetch every inbox notification for the account (notifications page). */
  hydrateAllForAccount: (
    accountId: number,
    options?: { force?: boolean },
  ) => Promise<void>;
  /** Force a fresh fetch of every inbox notification. */
  refreshAllForAccount: (accountId: number) => Promise<void>;
  /** Insert a realtime notification received over WebSocket. */
  receiveNotification: (
    accountId: number,
    notification: InboxNotification,
  ) => boolean;
  markOneAsSeen: (id: number) => Promise<void>;
  markAllAsSeen: () => Promise<void>;
  /** Clears every notification from the account's inbox. */
  clearAll: () => Promise<void>;
  reset: () => void;
}

// Prevents duplicate fetches when several components mount at once.
let hydratingAccountId: number | null = null;
let hydratingAllAccountId: number | null = null;
// Invalidates in-flight requests when the account changes or logs out.
let requestSequence = 0;
let allRequestSequence = 0;

function sortByDateDesc(items: InboxNotification[]): InboxNotification[] {
  return [...items].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );
}

function mergeInboxNotifications(
  current: InboxNotification[],
  incoming: InboxNotification[],
): InboxNotification[] {
  const byNotificationId = new Map<number, InboxNotification>();
  for (const item of [...current, ...incoming]) {
    if (!byNotificationId.has(item.notificationId)) {
      byNotificationId.set(item.notificationId, item);
    }
  }
  return sortByDateDesc(Array.from(byNotificationId.values()));
}

/** Merge where later sources (server) win for duplicate notification ids. */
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

export const useNotificationStore = create<NotificationState>()((set, get) => {
  const loadUnseen = async (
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

      set((state) => {
        // Keep notifications that arrived over WebSocket while the request was
        // in flight so the response cannot overwrite the live list.
        const live =
          state.ownerId === accountId || state.ownerId === null
            ? state.notifications
            : [];
        const merged = mergeInboxNotifications(live, items);

        return {
          notifications: merged,
          unseenTotal: merged.length,
          ownerId: accountId,
          isLoading: false,
          error: null,
        };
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

  const loadAll = async (
    accountId: number,
    options: { force?: boolean } = {},
  ) => {
    if (!options.force) {
      if (get().allOwnerId === accountId && !get().allError) return;
      if (hydratingAllAccountId === accountId) return;
    }

    const requestId = ++allRequestSequence;
    hydratingAllAccountId = accountId;
    const currentOwnerId = get().allOwnerId;
    set({
      ...(currentOwnerId !== null && currentOwnerId !== accountId
        ? { allNotifications: [] }
        : {}),
      isLoadingAll: true,
      allError: null,
    });

    try {
      const response = await fetchAllNotifications();

      if (requestId !== allRequestSequence) return;

      const items = (response.data?.items ?? []).map((item) => ({ ...item }));

      set((state) => {
        // Keep notifications that arrived over WebSocket while the request was
        // in flight; the server payload wins for entries it already contains.
        const liveAll =
          state.allOwnerId === accountId || state.allOwnerId === null
            ? state.allNotifications
            : [];
        const liveUnseen =
          state.ownerId === accountId || state.ownerId === null
            ? state.notifications
            : [];
        const mergedAll = mergeAllNotifications(
          [...liveAll, ...liveUnseen],
          items,
        );
        const unseen = mergedAll.filter((item) => !item.isSeen);

        return {
          allNotifications: mergedAll,
          allOwnerId: accountId,
          isLoadingAll: false,
          allError: null,
          notifications: unseen,
          unseenTotal: unseen.length,
          ownerId: accountId,
          isLoading: false,
          error: null,
        };
      });
    } catch (error) {
      if (requestId !== allRequestSequence) return;

      if (isAxiosError(error) && error.response?.status === 403) {
        set({
          allNotifications: [],
          allOwnerId: accountId,
          isLoadingAll: false,
          allError: null,
          notifications: [],
          unseenTotal: 0,
          ownerId: accountId,
          isLoading: false,
          error: null,
        });
        return;
      }

      set({
        isLoadingAll: false,
        allError: "Impossible de charger les notifications.",
      });
    } finally {
      if (requestId === allRequestSequence) {
        hydratingAllAccountId = null;
      }
    }
  };

  return {
    notifications: [],
    unseenTotal: 0,
    ownerId: null,
    isLoading: false,
    error: null,
    allNotifications: [],
    allOwnerId: null,
    isLoadingAll: false,
    allError: null,

    hydrateForAccount: (accountId: number) => loadUnseen(accountId),

    refreshForAccount: (accountId: number) =>
      loadUnseen(accountId, { force: true }),

    hydrateAllForAccount: (accountId: number, options) =>
      loadAll(accountId, options),

    refreshAllForAccount: (accountId: number) =>
      loadAll(accountId, { force: true }),

    receiveNotification: (
      accountId: number,
      notification: InboxNotification,
    ) => {
      const state = get();

      // Ignore stale events that belong to another account's session.
      if (state.ownerId !== null && state.ownerId !== accountId) {
        return false;
      }
      if (state.allOwnerId !== null && state.allOwnerId !== accountId) {
        return false;
      }

      const alreadyPresent =
        state.notifications.some(
          (item) =>
            item.id === notification.id ||
            item.notificationId === notification.notificationId,
        ) ||
        state.allNotifications.some(
          (item) =>
            item.id === notification.id ||
            item.notificationId === notification.notificationId,
        );
      if (alreadyPresent) return false;

      const unseenNotification = { ...notification, isSeen: false };
      const next = sortByDateDesc([
        unseenNotification,
        ...state.notifications,
      ]);
      const nextAll =
        state.allOwnerId === accountId
          ? sortByDateDesc([
              unseenNotification,
              ...state.allNotifications,
            ])
          : state.allNotifications;
      set({
        notifications: next,
        unseenTotal: next.length,
        ownerId: state.ownerId ?? accountId,
        allNotifications: nextAll,
      });
      return true;
    },

    markOneAsSeen: async (id: number) => {
      const state = get();
      const targetUnseen = state.notifications.find(
        (notification) => notification.id === id,
      );
      const targetAll = state.allNotifications.find(
        (notification) => notification.id === id,
      );
      const target = targetUnseen ?? targetAll;
      if (!target) return;

      const ownerIdAtStart = state.ownerId;
      const allOwnerIdAtStart = state.allOwnerId;
      const previousUnseen = state.notifications;
      const previousUnseenTotal = state.unseenTotal;
      const previousAll = state.allNotifications;

      const remaining = previousUnseen.filter(
        (notification) => notification.id !== id,
      );
      set({
        notifications: remaining,
        unseenTotal: remaining.length,
        allNotifications: previousAll.map((notification) =>
          notification.id === id
            ? { ...notification, isSeen: true }
            : notification,
        ),
      });

      try {
        await markInboxNotificationAsSeen(id);
      } catch {
        // Restore the item if the request failed and no fresher list replaced
        // the optimistic state in the meantime.
        set((current) => {
          if (
            current.ownerId !== ownerIdAtStart ||
            current.allOwnerId !== allOwnerIdAtStart
          ) {
            return current;
          }
          if (
            current.notifications.some(
              (notification) => notification.id === id,
            ) ||
            (current.ownerId === null && current.allOwnerId === null &&
              current.allNotifications.length !== previousAll.length)
          ) {
            return current;
          }
          return {
            notifications: previousUnseen,
            unseenTotal: previousUnseenTotal,
            allNotifications: previousAll,
          };
        });
      }
    },

    markAllAsSeen: async () => {
      const state = get();
      const previousUnseen = state.notifications;
      const previousUnseenTotal = state.unseenTotal;
      const previousAll = state.allNotifications;
      const hasUnseen =
        previousUnseen.length > 0 ||
        previousAll.some((notification) => !notification.isSeen);
      if (!hasUnseen) return;

      const ownerIdAtStart = state.ownerId;
      const allOwnerIdAtStart = state.allOwnerId;

      set({
        notifications: [],
        unseenTotal: 0,
        allNotifications: previousAll.map((notification) =>
          notification.isSeen
            ? notification
            : { ...notification, isSeen: true },
        ),
      });

      try {
        await markAllInboxNotificationsAsSeen();
      } catch {
        set((current) => {
          if (
            current.ownerId !== ownerIdAtStart ||
            current.allOwnerId !== allOwnerIdAtStart
          ) {
            return current;
          }
          if (
            current.notifications.length > 0 &&
            current.notifications !== previousUnseen
          ) {
            return current;
          }
          return {
            notifications: previousUnseen,
            unseenTotal: previousUnseenTotal,
            allNotifications: previousAll,
          };
        });
      }
    },

    clearAll: async () => {
      const state = get();
      const previousUnseen = state.notifications;
      const previousUnseenTotal = state.unseenTotal;
      const previousAll = state.allNotifications;
      if (previousUnseen.length === 0 && previousAll.length === 0) return;

      const ownerIdAtStart = state.ownerId;
      const allOwnerIdAtStart = state.allOwnerId;

      set({
        notifications: [],
        unseenTotal: 0,
        allNotifications: [],
        error: null,
        allError: null,
      });

      try {
        await clearAllInboxNotifications();
      } catch (error) {
        set((current) => {
          if (
            current.ownerId !== ownerIdAtStart ||
            current.allOwnerId !== allOwnerIdAtStart
          ) {
            return current;
          }
          return {
            notifications: previousUnseen,
            unseenTotal: previousUnseenTotal,
            allNotifications: previousAll,
          };
        });
        throw error;
      }
    },

    reset: () => {
      requestSequence += 1;
      allRequestSequence += 1;
      hydratingAccountId = null;
      hydratingAllAccountId = null;
      set({
        notifications: [],
        unseenTotal: 0,
        ownerId: null,
        isLoading: false,
        error: null,
        allNotifications: [],
        allOwnerId: null,
        isLoadingAll: false,
        allError: null,
      });
    },
  };
});
