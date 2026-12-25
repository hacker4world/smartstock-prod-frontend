import {
  Search,
  User,
  Car,
  Calendar,
  MapPin,
  X,
  Layers,
  CircleUser,
  Menu,
  Bell,
  CheckCheck,
  Loader2,
  Inbox,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import {
  formatNotificationDate,
  getNotificationTypeConfig,
  useUnseenNotifications,
} from "@/hooks/useNotifications";

interface DashboardHeaderProps {
  onOpenMobileMenu?: () => void;
}

export function DashboardHeader({ onOpenMobileMenu }: DashboardHeaderProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("clients");

  const [notifOpen, setNotifOpen] = useState(false);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const {
    canReceiveNotifications,
    notifications: unseenNotifications,
    unseenTotal,
    isLoading: notificationsLoading,
    error: notificationsError,
    markOneAsSeen,
    markAllAsSeen,
    refresh: refreshNotifications,
  } = useUnseenNotifications();

  const handleNotifOpenChange = (open: boolean) => {
    setNotifOpen(open);
    if (open) {
      void refreshNotifications();
    }
  };

  const handleMarkAllAsSeen = async () => {
    if (isMarkingAll) return;
    setIsMarkingAll(true);
    try {
      await markAllAsSeen();
    } finally {
      setIsMarkingAll(false);
    }
  };

  const [currentDate, setCurrentDate] = useState("");

  useEffect(() => {
    const now = new Date();
    const options: Intl.DateTimeFormatOptions = {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    };
    // Get date in French (e.g., "dimanche 26 janvier")
    const dateStr = now.toLocaleDateString("fr-FR", options);

    // Capitalize the first letter (French grammatical rule for dates)
    setCurrentDate(dateStr.charAt(0).toUpperCase() + dateStr.slice(1));
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      if (searchQuery.trim().length > 0) {
        setIsPopoverOpen(true);
        setActiveTab("clients"); // Reset to first tab on new search
      }
    }
  };

  const clearSearch = () => {
    setSearchQuery("");
    setIsPopoverOpen(false);
  };

  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-background/80 px-4 backdrop-blur-md sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {onOpenMobileMenu && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onOpenMobileMenu}
            className="shrink-0 lg:hidden"
            aria-label="Ouvrir le menu de navigation"
          >
            <Menu className="h-5 w-5" />
          </Button>
        )}

        {/* Search Section with Popover */}
        <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
          <PopoverTrigger asChild>
            <div className="group relative w-full max-w-[530px]">
             
            </div>
          </PopoverTrigger>

         
        </Popover>
      </div>

      {/* Actions */}
      <div className="flex shrink-0 items-center gap-2">
        {canReceiveNotifications && (
          <Popover open={notifOpen} onOpenChange={handleNotifOpenChange}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="relative"
              aria-label={
                unseenTotal > 0
                  ? `Notifications (${unseenTotal} non lue${
                      unseenTotal > 1 ? "s" : ""
                    })`
                  : "Notifications"
              }
            >
              <Bell className="h-5 w-5" />
              {unseenTotal > 0 && (
                <span
                  className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-none text-destructive-foreground"
                  aria-hidden="true"
                >
                  {unseenTotal > 99 ? "99+" : unseenTotal}
                </span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            className="w-80 p-0 sm:w-96"
            aria-label="Notifications non lues"
          >
            <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Notifications
                </p>
                <p className="text-xs text-muted-foreground">
                  {unseenTotal > 0
                    ? `${unseenTotal} non lue${unseenTotal > 1 ? "s" : ""}`
                    : "Aucune notification non lue"}
                </p>
              </div>
              {unseenTotal > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 shrink-0 px-2 text-xs"
                  onClick={handleMarkAllAsSeen}
                  disabled={isMarkingAll}
                >
                  <CheckCheck className="mr-1 h-3.5 w-3.5" />
                  Tout marquer comme lu
                </Button>
              )}
            </div>

            <div className="max-h-96 overflow-y-auto">
              {notificationsLoading && unseenNotifications.length === 0 ? (
                <div className="flex items-center justify-center gap-2 px-4 py-8 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Chargement des notifications...
                </div>
              ) : notificationsError && unseenNotifications.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                  {notificationsError}
                </div>
              ) : unseenNotifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 px-4 py-8 text-center text-muted-foreground">
                  <Inbox className="h-8 w-8" />
                  <p className="text-sm">Aucune notification non lue</p>
                </div>
              ) : (
                <ul className="divide-y">
                  {unseenNotifications.map((notification) => {
                    const config = getNotificationTypeConfig(notification.type);
                    const Icon = config.icon;
                    return (
                      <li key={notification.id}>
                        <button
                          type="button"
                          onClick={() =>
                            void markOneAsSeen(notification.id)
                          }
                          className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/60"
                          title="Marquer comme lue"
                        >
                          <span
                            className={cn(
                              "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                              config.bg,
                              config.color,
                            )}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-xs font-medium text-muted-foreground">
                              {config.label}
                            </span>
                            <span className="mt-0.5 block break-words text-sm text-foreground">
                              {notification.message}
                            </span>
                            <span className="mt-1 block text-xs text-muted-foreground">
                              {formatNotificationDate(notification.date)}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="border-t px-3 py-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="w-full justify-center text-xs"
                onClick={() => {
                  setNotifOpen(false);
                  navigate("/notifications");
                }}
              >
                Voir toutes les notifications
              </Button>
            </div>
          </PopoverContent>
        </Popover>
        )}

        <ThemeToggle />
        
        <div className="h-8 w-px bg-border mx-1 sm:mx-2" />
        <div className="text-right">
          <p className="hidden text-sm font-medium text-foreground sm:block">
            Bon retour
          </p>
          <p className="text-xs font-medium text-muted-foreground sm:font-normal">
            {currentDate}
          </p>
        </div>
      </div>
    </header>
  );
}
