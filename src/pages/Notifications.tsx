import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Bell,
  BellRing,
  CheckCheck,
  CircleUser,
  Package,
  Truck,
  Warehouse,
  HardHat,
  TriangleAlert,
  Loader2,
  RefreshCw,
  ChevronRight,
  Clock,
  Inbox,
  Filter,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Info,
  CalendarClock,
} from "lucide-react";
import { useState } from "react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils";
import {
  Notification,
  NotificationType,
  notificationTypes,
  useNotifications,
} from "@/hooks/useNotifications";

function formatNotificationDate(value: string | null | undefined): string {
  if (!value) return "—";
  try {
    const parsed = parseISO(value);
    if (Number.isNaN(parsed.getTime())) return value;
    return format(parsed, "dd MMMM yyyy 'à' HH:mm", { locale: fr });
  } catch {
    return value;
  }
}

const typeConfig: Record<
  NotificationType,
  { icon: React.ElementType; color: string; bg: string }
> = {
  all: { icon: Bell, color: "text-primary", bg: "bg-primary/10" },
  "new-import": {
    icon: Warehouse,
    color: "text-blue-500",
    bg: "bg-blue-500/10",
  },
  "new-export": { icon: Truck, color: "text-amber-500", bg: "bg-amber-500/10" },
  "new-account": {
    icon: CircleUser,
    color: "text-emerald-500",
    bg: "bg-emerald-500/10",
  },
  "new-request": {
    icon: HardHat,
    color: "text-violet-500",
    bg: "bg-violet-500/10",
  },
  "new-return": {
    icon: HardHat,
    color: "text-violet-500",
    bg: "bg-violet-500/10",
  },
  "stock-alert": {
    icon: TriangleAlert,
    color: "text-red-500",
    bg: "bg-red-500/10",
  },
  "event-reminder": {
    icon: CalendarClock,
    color: "text-sky-500",
    bg: "bg-sky-500/10",
  },
  "task-completed": {
    icon: CheckCircle2,
    color: "text-emerald-500",
    bg: "bg-emerald-500/10",
  },
};

/** Used when the API returns a type the frontend does not know (yet). */
const fallbackTypeConfig: (typeof typeConfig)[NotificationType] = {
  icon: Bell,
  color: "text-muted-foreground",
  bg: "bg-muted",
};

export function Notifications() {
  const {
    notifications,
    filteredNotifications,
    activeFilter,
    setActiveFilter,
    isLoading,
    setIsLoading,
  } = useNotifications();

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Notifications
          </h1>
          <p className="text-muted-foreground mt-1">
            Restez informé des dernières activités et alertes
          </p>
        </div>
      </div>

      {/* Filter Chips */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {notificationTypes.map((type) => (
          <button
            key={type.value}
            onClick={() => setActiveFilter(type.value)}
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all duration-200",
              activeFilter === type.value
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground border border-border/50",
            )}
          >
            {type.value !== "all" && (
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  activeFilter === type.value
                    ? "bg-primary-foreground"
                    : typeConfig[type.value].color.replace("text", "bg"),
                )}
              />
            )}
            {type.label}
            {type.value !== "all" &&
              notifications.filter((n) => n.type === type.value).length > 0 && (
                <span
                  className={cn(
                    "ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-semibold",
                    activeFilter === type.value
                      ? "bg-primary-foreground/20 text-primary-foreground"
                      : "bg-muted-foreground/10 text-muted-foreground",
                  )}
                >
                  {notifications.filter((n) => n.type === type.value).length}
                </span>
              )}
          </button>
        ))}
      </div>

      {/* Loading State */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Chargement des notifications...
          </p>
        </div>
      ) : filteredNotifications.length === 0 ? (
        /* Empty State */
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted/50">
            <Inbox className="h-8 w-8 text-muted-foreground/40" />
          </div>
          <div className="text-center">
            <h3 className="text-lg font-semibold text-foreground">
              Aucune notification
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              {activeFilter === "all"
                ? "Vous n'avez aucune notification pour le moment"
                : `Aucune notification de type "${notificationTypes.find((t) => t.value === activeFilter)?.label}"`}
            </p>
          </div>
        </div>
      ) : (
        /* Notifications Feed */
        <div className="space-y-3">
          {filteredNotifications.map((notification) => (
            <NotificationCard
              key={notification.id}
              notification={notification}
            />
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}

function NotificationCard({ notification }: { notification: Notification }) {
  const config = typeConfig[notification.type] ?? fallbackTypeConfig;
  const Icon = config.icon;

  return (
    <div
      className={cn(
        "group relative flex items-start gap-4 rounded-xl border p-5 transition-all duration-200",

        "border-primary/20 bg-primary/[0.02] shadow-sm hover:shadow-md hover:border-primary/30",
      )}
    >
      {/* Icon */}
      <div
        className={cn(
          "flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl",
          config.bg,
        )}
      >
        <Icon className={cn("h-5 w-5", config.color)} />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className={cn("text-sm font-semibold", "text-foreground")}>
              {notification.type === "new-account" && "Nouveau compte :"}
              {notification.type === "new-import" && "Nouvelle Entrée :"}
              {notification.type === "new-export" && "Nouvelle Sortie :"}
              {notification.type === "new-request" && "Demande d'article :"}
              {notification.type === "new-return" && "Retour d'article :"}
              {notification.type === "stock-alert" && "Alerte du stock :"}
              {notification.type === "event-reminder" && "Rappel d'événement :"}
              {notification.type === "task-completed" && "Tâche terminée :"}
              {!(notification.type in typeConfig) && "Notification :"}
            </h3>
            <p
              className={cn(
                "mt-1 text-sm leading-relaxed",
                "text-muted-foreground",
              )}
            >
              {notification.message}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-3 flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground/60">
            <Clock className="h-3.5 w-3.5" />
            <span>{formatNotificationDate(notification.date)}</span>
          </div>
          <Badge
            variant="outline"
            className={cn(
              "text-[10px] px-2 py-0 h-5 font-medium border-0",
              config.bg,
              config.color,
            )}
          >
            {
              notificationTypes.find((t) => t.value === notification.type)
                ?.label ?? "Notification"
            }
          </Badge>
        </div>
      </div>
    </div>
  );
}
