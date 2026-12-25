import { useEffect } from "react";
import { NotificationType } from "@/models/notification.model";
import { PermissionName } from "@/models/permissions.enum";
import { useAuthStore } from "@/store/authStore";
import { useNotificationStore } from "@/store/notificationStore";

export { NotificationType };
export type {
  InboxNotification,
  UnseenNotificationsData,
} from "@/models/notification.model";
export {
  getNotificationTypeConfig,
  notificationTypeConfig,
  type NotificationTypeConfig,
} from "@/lib/notificationTypeConfig";
export { formatNotificationDate } from "@/lib/notificationDate";

/**
 * Dashboard notification state: loads the current account's unseen inbox on
 * mount and exposes the unseen list, count and seen actions. Realtime updates
 * are pushed into the same store by `notification-socket.service`.
 */
export function useUnseenNotifications() {
  const accountId = useAuthStore((state) => state.account?.id ?? null);
  const permissions = useAuthStore((state) => state.permissions);
  const canReceiveNotifications =
    permissions?.some(
      (permission) => permission.name === PermissionName.RECEIVE_NOTIFICATIONS,
    ) ?? false;
  const notifications = useNotificationStore((state) => state.notifications);
  const unseenTotal = useNotificationStore((state) => state.unseenTotal);
  const isLoading = useNotificationStore((state) => state.isLoading);
  const error = useNotificationStore((state) => state.error);
  const hydrateForAccount = useNotificationStore(
    (state) => state.hydrateForAccount,
  );
  const refreshForAccount = useNotificationStore(
    (state) => state.refreshForAccount,
  );
  const markOneAsSeen = useNotificationStore((state) => state.markOneAsSeen);
  const markAllAsSeen = useNotificationStore((state) => state.markAllAsSeen);
  const reset = useNotificationStore((state) => state.reset);

  useEffect(() => {
    if (accountId != null && canReceiveNotifications) {
      void hydrateForAccount(accountId);
    } else {
      reset();
    }
  }, [accountId, canReceiveNotifications, hydrateForAccount, reset]);

  return {
    canReceiveNotifications,
    notifications,
    unseenTotal,
    isLoading,
    error,
    markOneAsSeen,
    markAllAsSeen,
    refresh: () => {
      if (accountId != null && canReceiveNotifications) {
        return refreshForAccount(accountId);
      }
      return Promise.resolve();
    },
  };
}
