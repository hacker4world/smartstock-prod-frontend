import { useEffect } from "react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import {
  Bell,
  CalendarClock,
  CheckCircle2,
  CircleUser,
  ClipboardList,
  PackageMinus,
  PackagePlus,
  RotateCcw,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { NotificationType } from "@/models/notification.model";
import { PermissionName } from "@/models/permissions.enum";
import { useAuthStore } from "@/store/authStore";
import { useNotificationStore } from "@/store/notificationStore";

export { NotificationType };
export type {
  InboxNotification,
  UnseenNotificationsData,
} from "@/models/notification.model";

export interface NotificationTypeConfig {
  label: string;
  icon: LucideIcon;
  color: string;
  bg: string;
}

export const notificationTypeConfig: Record<
  NotificationType,
  NotificationTypeConfig
> = {
  [NotificationType.NEW_ACCOUNT]: {
    label: "Nouveau compte",
    icon: CircleUser,
    color: "text-sky-600 dark:text-sky-400",
    bg: "bg-sky-500/10",
  },
  [NotificationType.NEW_IMPORT]: {
    label: "Nouvelle entrée",
    icon: PackagePlus,
    color: "text-emerald-600 dark:text-emerald-400",
    bg: "bg-emerald-500/10",
  },
  [NotificationType.NEW_EXPORT]: {
    label: "Nouvelle sortie",
    icon: PackageMinus,
    color: "text-orange-600 dark:text-orange-400",
    bg: "bg-orange-500/10",
  },
  [NotificationType.NEW_REQUEST]: {
    label: "Demande d'articles",
    icon: ClipboardList,
    color: "text-indigo-600 dark:text-indigo-400",
    bg: "bg-indigo-500/10",
  },
  [NotificationType.NEW_RETURN]: {
    label: "Retour d'articles",
    icon: RotateCcw,
    color: "text-violet-600 dark:text-violet-400",
    bg: "bg-violet-500/10",
  },
  [NotificationType.STOCK_ALERT]: {
    label: "Alerte de stock",
    icon: TriangleAlert,
    color: "text-destructive",
    bg: "bg-destructive/10",
  },
  [NotificationType.EVENT_REMINDER]: {
    label: "Rappel d'événement",
    icon: CalendarClock,
    color: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-500/10",
  },
  [NotificationType.TASK_COMPLETED]: {
    label: "Tâche terminée",
    icon: CheckCircle2,
    color: "text-teal-600 dark:text-teal-400",
    bg: "bg-teal-500/10",
  },
};

export function getNotificationTypeConfig(type: NotificationType) {
  return (
    notificationTypeConfig[type] ?? {
      label: "Notification",
      icon: Bell,
      color: "text-muted-foreground",
      bg: "bg-muted",
    }
  );
}

export function formatNotificationDate(value: string | null | undefined): string {
  if (!value) return "";
  try {
    const parsed = parseISO(value);
    if (Number.isNaN(parsed.getTime())) return value;
    return format(parsed, "dd MMMM yyyy 'à' HH:mm", { locale: fr });
  } catch {
    return value;
  }
}

/**
 * Dashboard notification state: loads the current account's unseen inbox on
 * mount and exposes the unseen list, count and seen actions. No websockets yet.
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
