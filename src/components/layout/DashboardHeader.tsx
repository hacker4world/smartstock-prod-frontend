import {
  Bell,
  Search,
  User,
  Car,
  Calendar,
  MapPin,
  X,
  Layers,
  TriangleAlert,
  PackageMinus,
  PackageX,
  CircleUser,
  Package,
  Truck,
  HardHat,
  Clock,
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
import { useNotificationStore } from "@/store/notificationStore";
import { useNavigate } from "react-router-dom";
import { NotificationType, notificationTypes } from "@/hooks/useNotifications";

export function DashboardHeader() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("clients");

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifTab, setNotifTab] = useState("reservations");

  const [currentDate, setCurrentDate] = useState("");

  useEffect(() => {
    const now = new Date();
    const options: Intl.DateTimeFormatOptions = {
      weekday: "long",
      day: "numeric",
      month: "long",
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
  const { notifications, unreadCountByType } = useNotificationStore();

  // Recent notifications by type for the tabs
  const getNotificationsByType = (type: string) => {
    if (type === "all") return notifications.slice(0, 10);
    return notifications.filter((n) => n.type === type).slice(0, 10);
  };

  const typeTabIcons: Record<string, React.ElementType> = {
    "new-account": CircleUser,
    "new-import": Package,
    "new-export": Truck,
    "new-request": HardHat,
    "new-return": HardHat,
    "stock-alert": TriangleAlert,
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/80 px-6 backdrop-blur-md">
      {/* Search Section with Popover */}
      <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
        <PopoverTrigger asChild>
          <div className="relative w-[530px] group">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
            <Input
              type="search"
              placeholder="Recherchez comptes, fournisseurs, fabricants, chantiers, etc..."
              className="w-full bg-secondary/50 pl-10 pr-8 border-border focus:border-primary focus:ring-primary transition-all"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleKeyDown}
            />
            {searchQuery && (
              <button
                onClick={clearSearch}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground rounded-full p-0.5 hover:bg-secondary"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        </PopoverTrigger>

        <PopoverContent className="w-[600px] p-0" align="start">
          <Tabs
            defaultValue="clients"
            value={activeTab}
            onValueChange={setActiveTab}
            className="w-full"
          >
            <TabsList className="grid w-full grid-cols-4 h-14 rounded-none border-b border-border bg-transparent p-0">
              <TabsTrigger
                value="clients"
                className="flex items-center gap-2 text-xs font-medium text-muted-foreground data-[state=active]:text-blue-600 dark:data-[state=active]:text-blue-400 data-[state=active]:bg-blue-50/50 dark:data-[state=active]:bg-blue-950/20 transition-all hover:text-foreground"
              >
                <User className="h-4 w-4" />
                Clients
              </TabsTrigger>

              <TabsTrigger
                value="vehicules"
                className="flex items-center gap-2 text-xs font-medium text-muted-foreground data-[state=active]:text-emerald-600 dark:data-[state=active]:text-emerald-400 data-[state=active]:bg-emerald-50/50 dark:data-[state=active]:bg-emerald-950/20 transition-all hover:text-foreground"
              >
                <Car className="h-4 w-4" />
                Véhicules
              </TabsTrigger>

              <TabsTrigger
                value="locations"
                className="flex items-center gap-2 text-xs font-medium text-muted-foreground data-[state=active]:text-orange-600 dark:data-[state=active]:text-orange-400 data-[state=active]:bg-orange-50/50 dark:data-[state=active]:bg-orange-950/20 transition-all hover:text-foreground"
              >
                <MapPin className="h-4 w-4" />
                Locations
              </TabsTrigger>

              <TabsTrigger
                value="reservations"
                className="flex items-center gap-2 text-xs font-medium text-muted-foreground data-[state=active]:text-purple-600 dark:data-[state=active]:text-purple-400 data-[state=active]:bg-purple-50/50 dark:data-[state=active]:bg-purple-950/20 transition-all hover:text-foreground"
              >
                <Calendar className="h-4 w-4" />
                Réservations
              </TabsTrigger>
            </TabsList>

            <div className="p-4">
              {/* Clients Tab */}
              <TabsContent
                value="clients"
                className="mt-0 space-y-2 focus:outline-none"
              >
                <div className="text-center py-2">
                  <span className="text-xs text-muted-foreground italic">
                    1 résultat trouvé pour "{searchQuery}"
                  </span>
                </div>
              </TabsContent>

              {/* Vehicles Tab */}
              <TabsContent
                value="vehicules"
                className="mt-0 space-y-2 focus:outline-none"
              >
                <div className="text-center py-2">
                  <span className="text-xs text-muted-foreground italic">
                    1 résultat trouvé pour "{searchQuery}"
                  </span>
                </div>
              </TabsContent>

              {/* Locations Tab */}
              <TabsContent
                value="locations"
                className="mt-0 space-y-2 focus:outline-none"
              >
                <div className="text-center py-2">
                  <span className="text-xs text-muted-foreground italic">
                    1 résultat trouvé pour "{searchQuery}"
                  </span>
                </div>
              </TabsContent>

              {/* Reservations Tab */}
              <TabsContent
                value="reservations"
                className="mt-0 space-y-2 focus:outline-none"
              >
                <div className="text-center py-2">
                  <span className="text-xs text-muted-foreground italic">
                    1 résultat trouvé pour "{searchQuery}"
                  </span>
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </PopoverContent>
      </Popover>

      {/* Actions */}
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <Popover open={notifOpen} onOpenChange={setNotifOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className={cn(
                "relative text-muted-foreground hover:text-foreground transition-colors",
                notifOpen && "bg-accent text-accent-foreground",
              )}
            >
              <Bell className="h-5 w-5" />
              {unreadCountByType.all > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground animate-pulse">
                  {unreadCountByType.all > 9 ? "9+" : unreadCountByType.all}
                </span>
              )}
            </Button>
          </PopoverTrigger>

          <PopoverContent className="w-[540px] p-0" align="end">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/30">
              <h4 className="font-semibold text-sm">Notifications</h4>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 text-xs text-primary"
                onClick={() => {
                  // Determine which type is active and mark those as read
                  const type = notifTab as NotificationType;
                  useNotificationStore.getState().markAllAsRead(type);
                }}
              >
                Tout marquer comme lu
              </Button>
            </div>

            <Tabs
              defaultValue={notificationTypes[1].value}
              value={notifTab}
              onValueChange={setNotifTab}
              className="w-full"
            >
              <TabsList
                className="grid w-full h-14 rounded-none border-b border-border bg-transparent p-0"
                style={{
                  gridTemplateColumns: `repeat(${Math.min(4, notificationTypes.length - 1)}, 1fr)`,
                }}
              >
                {notificationTypes
                  .filter((t) => t.value !== "all")
                  .slice(0, 4)
                  .map((type) => {
                    const Icon = typeTabIcons[type.value] || Bell;
                    const count = unreadCountByType[type.value] || 0;
                    return (
                      <TabsTrigger
                        key={type.value}
                        value={type.value}
                        className="flex flex-col items-center justify-center gap-1.5 text-[11px] font-medium text-muted-foreground data-[state=active]:text-primary data-[state=active]:bg-primary/5 transition-all hover:text-foreground border-b-2 border-transparent data-[state=active]:border-primary relative"
                      >
                        <Icon className="h-4 w-4" />
                        <span>{type.label}</span>
                        {count > 0 && (
                          <span className="absolute -top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground">
                            {count > 9 ? "9+" : count}
                          </span>
                        )}
                      </TabsTrigger>
                    );
                  })}
              </TabsList>

              <div className="max-h-[500px] overflow-y-auto">
                {notificationTypes
                  .filter((t) => t.value !== "all")
                  .slice(0, 4)
                  .map((type) => {
                    const items = getNotificationsByType(type.value);
                    return (
                      <TabsContent
                        key={type.value}
                        value={type.value}
                        className="mt-0 focus:outline-none"
                      >
                        {items.length === 0 ? (
                          <div className="flex flex-col items-center justify-center py-12 gap-2">
                            <Inbox className="h-6 w-6 text-muted-foreground/30" />
                            <p className="text-xs text-muted-foreground">
                              Aucune notification
                            </p>
                          </div>
                        ) : (
                          <div className="divide-y divide-border/50">
                            {items.map((notif) => {
                              const Icon = typeTabIcons[notif.type] || Bell;
                              return (
                                <div
                                  key={notif.id}
                                  className={cn(
                                    "flex items-start gap-3 px-4 py-3 hover:bg-muted/50 cursor-pointer transition-colors",
                                    !notif.isRead && "bg-primary/[0.02]",
                                  )}
                                  onClick={() => navigate("/notifications")}
                                >
                                  <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-muted">
                                    <Icon className="h-4 w-4 text-primary" />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p
                                      className={cn(
                                        "text-sm",
                                        !notif.isRead && "font-medium",
                                      )}
                                    >
                                      {notif.message}
                                    </p>
                                    <div className="flex items-center gap-1 mt-1">
                                      <Clock className="h-3 w-3 text-muted-foreground/50" />
                                      <span className="text-xs text-muted-foreground">
                                        {notif.date}
                                      </span>
                                    </div>
                                  </div>
                                  {!notif.isRead && (
                                    <div className="h-2 w-2 flex-shrink-0 rounded-full bg-primary mt-1.5" />
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </TabsContent>
                    );
                  })}
              </div>
            </Tabs>
          </PopoverContent>
        </Popover>
        <div className="h-8 w-px bg-border mx-2" />
        <div className="text-right hidden sm:block">
          <p className="text-sm font-medium text-foreground">Welcome back</p>
          <p className="text-xs text-muted-foreground">{currentDate}</p>
        </div>
      </div>
    </header>
  );
}
