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
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const notificationTypes = [
  { value: "all", label: "Toutes" },
  { value: "import", label: "Entrées" },
  { value: "export", label: "Sorties" },
  { value: "account", label: "Comptes" },
  { value: "requests", label: "Demande d'articles" },
  { value: "retours", label: "Retours d'articles" },
  { value: "alert", label: "Alertes du stock" },
] as const;

type NotificationType = (typeof notificationTypes)[number]["value"];

interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  actionable?: boolean;
}

const typeConfig: Record<
  NotificationType,
  { icon: React.ElementType; color: string; bg: string }
> = {
  all: { icon: Bell, color: "text-primary", bg: "bg-primary/10" },
  import: { icon: Warehouse, color: "text-blue-500", bg: "bg-blue-500/10" },
  export: { icon: Truck, color: "text-amber-500", bg: "bg-amber-500/10" },
  account: {
    icon: CircleUser,
    color: "text-emerald-500",
    bg: "bg-emerald-500/10",
  },
  requests: { icon: HardHat, color: "text-violet-500", bg: "bg-violet-500/10" },
  retours: { icon: HardHat, color: "text-violet-500", bg: "bg-violet-500/10" },
  alert: {
    icon: TriangleAlert,
    color: "text-red-500",
    bg: "bg-red-500/10",
  },
};

// Placeholder data — will be replaced with real data later
const placeholderNotifications: Notification[] = [
  {
    id: "1",
    type: "import",
    title: "Nouvelle entrée en attente",
    message:
      "Une livraison de 150 unités de ciment a été enregistrée et attend validation.",
    timestamp: "Il y a 5 minutes",
    read: false,
    actionable: true,
  },
  {
    id: "2",
    type: "export",
    title: "Sortie confirmée",
    message:
      "La sortie de 45 sacs de plâtre pour le chantier El Omrane a été confirmée.",
    timestamp: "Il y a 12 minutes",
    read: false,
    actionable: false,
  },
  {
    id: "3",
    type: "account",
    title: "Nouveau compte en attente",
    message:
      "L'utilisateur Ahmed Ben Salah a créé un compte et attend son activation.",
    timestamp: "Il y a 1 heure",
    read: false,
    actionable: true,
  },
  {
    id: "4",
    type: "alert",
    title: "Stock critique",
    message:
      "Le stock de fer à béton (Ø12) est descendu sous le seuil minimum. 25 unités restantes.",
    timestamp: "Il y a 2 heures",
    read: false,
    actionable: true,
  },
  {
    id: "5",
    type: "import",
    title: "Chantier mis à jour",
    message:
      "Le statut du chantier Résidence Les Jardins est passé à 'En cours'.",
    timestamp: "Il y a 3 heures",
    read: true,
    actionable: false,
  },
  {
    id: "6",
    type: "import",
    title: "Entrée confirmée",
    message:
      "La livraison de 200 briques du fournisseur MateriauxPlus a été confirmée.",
    timestamp: "Hier à 14:30",
    read: true,
    actionable: false,
  },
  {
    id: "7",
    type: "export",
    title: "Nouvelle sortie en attente",
    message:
      "Une demande de sortie de 30 sacs de chaux pour le chantier Medina a été soumise.",
    timestamp: "Hier à 11:15",
    read: true,
    actionable: true,
  },
  {
    id: "8",
    type: "alert",
    title: "Alerte fournisseur",
    message:
      "Le fournisseur SOTACIB a mis à jour ses tarifs. Vérifier les nouveaux prix.",
    timestamp: "Hier à 09:00",
    read: true,
    actionable: false,
  },
];

export function Notifications() {
  const [activeFilter, setActiveFilter] = useState<NotificationType>("all");
  const [notifications] = useState<Notification[]>(placeholderNotifications);
  const [isLoading] = useState(false);

  const filteredNotifications =
    activeFilter === "all"
      ? notifications
      : notifications.filter((n) => n.type === activeFilter);

  const unreadCount = notifications.filter((n) => !n.read).length;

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
        <div className="flex items-center gap-3">
          {unreadCount > 0 && (
            <Button variant="outline" className="gap-2 h-10 shadow-sm">
              <CheckCheck className="h-4 w-4" />
              Tout marquer comme lu
            </Button>
          )}
          <Button variant="outline" className="gap-2 h-10 shadow-sm">
            <RefreshCw className="h-4 w-4" />
            Actualiser
          </Button>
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
          {/* Unread section header */}
          {filteredNotifications.some((n) => !n.read) && (
            <div className="flex items-center gap-2 mb-1">
              <BellRing className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium text-foreground">
                Non lues
              </span>
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary/10 px-1.5 text-xs font-semibold text-primary">
                {filteredNotifications.filter((n) => !n.read).length}
              </span>
            </div>
          )}

          {filteredNotifications
            .filter((n) => !n.read)
            .map((notification) => (
              <NotificationCard
                key={notification.id}
                notification={notification}
              />
            ))}

          {/* Read section header */}
          {filteredNotifications.some((n) => n.read) && (
            <div className="flex items-center gap-2 mt-8 mb-1">
              <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium text-muted-foreground">
                Lues
              </span>
            </div>
          )}

          {filteredNotifications
            .filter((n) => n.read)
            .map((notification) => (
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
  const config = typeConfig[notification.type];
  const Icon = config.icon;

  return (
    <div
      className={cn(
        "group relative flex items-start gap-4 rounded-xl border p-5 transition-all duration-200",
        notification.read
          ? "border-border/60 bg-card/50 hover:bg-card hover:border-border"
          : "border-primary/20 bg-primary/[0.02] shadow-sm hover:shadow-md hover:border-primary/30",
      )}
    >
      {/* Unread indicator dot */}
      {!notification.read && (
        <span className="absolute top-5 left-5 h-2 w-2 rounded-full bg-primary animate-pulse" />
      )}

      {/* Icon */}
      <div
        className={cn(
          "flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl",
          config.bg,
          notification.read && "opacity-70",
        )}
      >
        <Icon
          className={cn(
            "h-5 w-5",
            config.color,
            notification.read && "opacity-70",
          )}
        />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3
              className={cn(
                "text-sm font-semibold",
                notification.read ? "text-foreground/70" : "text-foreground",
              )}
            >
              {notification.title}
            </h3>
            <p
              className={cn(
                "mt-1 text-sm leading-relaxed",
                notification.read
                  ? "text-muted-foreground/60"
                  : "text-muted-foreground",
              )}
            >
              {notification.message}
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex flex-shrink-0 items-center gap-2">
            {notification.actionable && (
              <Button
                size="sm"
                className="h-8 gap-1.5 text-xs opacity-0 group-hover:opacity-100 transition-opacity"
              >
                Voir
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="mt-3 flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground/60">
            <Clock className="h-3.5 w-3.5" />
            <span>{notification.timestamp}</span>
          </div>
          <Badge
            variant="outline"
            className={cn(
              "text-[10px] px-2 py-0 h-5 font-medium border-0",
              config.bg,
              config.color,
              notification.read && "opacity-60",
            )}
          >
            {
              notificationTypes.find((t) => t.value === notification.type)
                ?.label
            }
          </Badge>
        </div>
      </div>
    </div>
  );
}
