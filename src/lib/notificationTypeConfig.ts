import {
  Bell,
  CalendarClock,
  CheckCircle2,
  CircleUser,
  ClipboardCheck,
  ClipboardList,
  PackageCheck,
  PackageMinus,
  PackagePlus,
  RotateCcw,
  ShoppingCart,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { NotificationType } from "@/models/notification.model";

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
  [NotificationType.NEW_TASK]: {
    label: "Nouvelle tâche",
    icon: ClipboardList,
    color: "text-blue-600 dark:text-blue-400",
    bg: "bg-blue-500/10",
  },
  [NotificationType.TASK_COMPLETED]: {
    label: "Tâche terminée",
    icon: CheckCircle2,
    color: "text-teal-600 dark:text-teal-400",
    bg: "bg-teal-500/10",
  },
  [NotificationType.IMPORT_CONFIRMED]: {
    label: "Import confirmé",
    icon: PackageCheck,
    color: "text-emerald-600 dark:text-emerald-400",
    bg: "bg-emerald-500/10",
  },
  [NotificationType.EXPORT_CONFIRMED]: {
    label: "Exportation confirmée",
    icon: PackageCheck,
    color: "text-orange-600 dark:text-orange-400",
    bg: "bg-orange-500/10",
  },
  [NotificationType.PURCHASE_REQUEST_CONFIRMED]: {
    label: "Demande d'achat confirmée",
    icon: ShoppingCart,
    color: "text-cyan-600 dark:text-cyan-400",
    bg: "bg-cyan-500/10",
  },
  [NotificationType.REQUEST_CONFIRMED]: {
    label: "Demande d'articles confirmée",
    icon: ClipboardCheck,
    color: "text-indigo-600 dark:text-indigo-400",
    bg: "bg-indigo-500/10",
  },
  [NotificationType.RETURN_CONFIRMED]: {
    label: "Retour d'articles confirmé",
    icon: RotateCcw,
    color: "text-violet-600 dark:text-violet-400",
    bg: "bg-violet-500/10",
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
