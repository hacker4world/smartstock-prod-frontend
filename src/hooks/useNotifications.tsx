import { fetchAllNotifications } from "@/services/notifications.service";
import { useNotificationStore } from "@/store/notificationStore";
import { useEffect, useState, useMemo } from "react";

export enum NotificationType {
  ALL = "all",
  NEW_ACCOUNT = "new-account",
  NEW_IMPORT = "new-import",
  NEW_EXPORT = "new-export",
  NEW_REQUEST = "new-request",
  NEW_RETURN = "new-return",
  STOCK_ALERT = "stock-alert",
  EVENT_REMINDER = "event-reminder",
  TASK_COMPLETED = "task-completed",
}

export interface Notification {
  id: number;
  date: string;
  message: string;
  type: NotificationType;
  /** Whether the logged-in account has seen this notification. */
  isSeen: boolean;
}

export const notificationTypes = [
  { value: "all", label: "Tous" },
  { value: "new-account", label: "Nouveau compte" },
  { value: "new-import", label: "Nouvelle Entrée" },
  { value: "new-export", label: "Nouvelle Sortie" },
  { value: "new-request", label: "Demandes d'articles" },
  { value: "new-return", label: "Retours d'articles" },
  { value: "stock-alert", label: "Alertes du stock" },
  { value: "event-reminder", label: "Rappels d'événements" },
  { value: "task-completed", label: "Tâches terminées" },
];

export function useNotifications() {
  const { notifications, setNotifications, addNotification, markOneAsSeen } =
    useNotificationStore();

  const [activeFilter, setActiveFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(false);

  // Fetch on mount
  useEffect(() => {
    setIsLoading(true);
    fetchAllNotifications()
      .then((response) => {
        setNotifications(response.data.data.items);
      })
      .finally(() => setIsLoading(false));
  }, [setNotifications]);

  // Derive filtered list reactively (re-runs when notifications or filter change)
  const filteredNotifications = useMemo(() => {
    if (activeFilter === "all") return notifications;
    return notifications.filter((n) => n.type === activeFilter);
  }, [notifications, activeFilter]);

  return {
    notifications,
    filteredNotifications,
    activeFilter,
    setActiveFilter,
    isLoading,
    setIsLoading,
    addNotification,
    markOneAsSeen,
  };
}
