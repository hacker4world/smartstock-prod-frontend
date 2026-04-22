import {
  Bell,
  Search,
  User,
  Car,
  Calendar,
  MapPin,
  ArrowRight,
  X,
  ClipboardCheck,
  Clock,
  Wrench,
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
import { Badge } from "@/components/ui/badge";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

// Mock Data for demonstration
const mockResults = {
  clients: [
    {
      id: "1",
      name: "Jean Dupont",
      sub: "Client VIP • +33 6 12 34 56 78",
      type: "client",
    },
  ],
  vehicules: [
    {
      id: "2",
      name: "Peugeot 3008",
      sub: "AA-123-BB • Essence • Disponible",
      type: "vehicle",
    },
  ],
  locations: [
    {
      id: "3",
      name: "Location #L-902",
      sub: "Jean Dupont • Peugeot 3008 • En cours",
      type: "location",
    },
  ],
  reservations: [
    {
      id: "4",
      name: "Réservation #R-105",
      sub: "Marie Curie • Renault Clio • Demain 09:00",
      type: "reservation",
    },
  ],
};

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

  const notificationData = {
    reservations: [
      {
        id: 1,
        title: "Nouvelle réservation",
        desc: "Peugeot 3008 - Jean Dupont",
        time: "Il y a 2 min",
      },
      {
        id: 2,
        title: "Location en retard",
        desc: "Renault Clio - Marie Curie",
        time: "Il y a 1 heure",
      },
    ],
    maintenance: [
      {
        id: 3,
        title: "Vidange programmée",
        desc: "Citroën C3 - 50,000km",
        time: "Demain 09:00",
      },
      {
        id: 4,
        title: "Usure pneus",
        desc: "Peugeot 308 - Contrôle requis",
        time: "Hier",
      },
    ],
    visite: [
      {
        id: 5,
        title: "Visite technique",
        desc: "Fiat 500 - Centre Auto Nord",
        time: "Lundi 14:00",
      },
      {
        id: 6,
        title: "Rappel visite",
        desc: "Toyota Yaris - Dernier délai",
        time: "Semaine prochaine",
      },
    ],
  };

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

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/80 px-6 backdrop-blur-md">
      {/* Search Section with Popover */}
      <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
        <PopoverTrigger asChild>
          <div className="relative w-[530px] group">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
            <Input
              type="search"
              placeholder="Recherchez clients, véhicules, réservations... (Appuyez sur Entrée)..."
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
                {mockResults.clients.map((item) => (
                  <button
                    key={item.id}
                    className="flex w-full items-center justify-between rounded-lg border border-border bg-card p-3 text-left transition-colors hover:bg-accent hover:border-primary/50 group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400">
                        <User className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          {item.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {item.sub}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  </button>
                ))}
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
                {mockResults.vehicules.map((item) => (
                  <button
                    key={item.id}
                    className="flex w-full items-center justify-between rounded-lg border border-border bg-card p-3 text-left transition-colors hover:bg-accent hover:border-primary/50 group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400">
                        <Car className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          {item.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {item.sub}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  </button>
                ))}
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
                {mockResults.locations.map((item) => (
                  <button
                    key={item.id}
                    className="flex w-full items-center justify-between rounded-lg border border-border bg-card p-3 text-left transition-colors hover:bg-accent hover:border-primary/50 group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-100 text-orange-600 dark:bg-orange-900/20 dark:text-orange-400">
                        <MapPin className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground flex items-center gap-2">
                          {item.name}
                          <Badge
                            variant="outline"
                            className="text-[10px] h-4 px-1 border-orange-200 text-orange-700 bg-orange-50 dark:bg-orange-900/20 dark:border-orange-800 dark:text-orange-400"
                          >
                            Active
                          </Badge>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {item.sub}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  </button>
                ))}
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
                {mockResults.reservations.map((item) => (
                  <button
                    key={item.id}
                    className="flex w-full items-center justify-between rounded-lg border border-border bg-card p-3 text-left transition-colors hover:bg-accent hover:border-primary/50 group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-purple-100 text-purple-600 dark:bg-purple-900/20 dark:text-purple-400">
                        <Calendar className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          {item.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {item.sub}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  </button>
                ))}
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
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground animate-pulse">
                3
              </span>
            </Button>
          </PopoverTrigger>

          <PopoverContent className="w-[540px] p-0" align="end">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/30">
              <h4 className="font-semibold text-sm">Notifications</h4>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 text-xs text-primary"
              >
                Tout marquer comme lu
              </Button>
            </div>

            <Tabs
              defaultValue="reservations"
              value={notifTab}
              onValueChange={setNotifTab}
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-3 h-14 rounded-none border-b border-border bg-transparent p-0">
                <TabsTrigger
                  value="reservations"
                  className="flex flex-col items-center justify-center gap-1.5 text-[11px] font-medium text-muted-foreground data-[state=active]:text-blue-600 dark:data-[state=active]:text-blue-400 data-[state=active]:bg-blue-50/50 dark:data-[state=active]:bg-blue-950/20 transition-all hover:text-foreground border-b-2 border-transparent data-[state=active]:border-blue-600"
                >
                  <Calendar className="h-4.5 w-4.5" />
                  <span>Réservations</span>
                </TabsTrigger>

                <TabsTrigger
                  value="maintenance"
                  className="flex flex-col items-center justify-center gap-1.5 text-[11px] font-medium text-muted-foreground data-[state=active]:text-orange-600 dark:data-[state=active]:text-orange-400 data-[state=active]:bg-orange-50/50 dark:data-[state=active]:bg-orange-950/20 transition-all hover:text-foreground border-b-2 border-transparent data-[state=active]:border-orange-600"
                >
                  <Wrench className="h-4.5 w-4.5" />
                  <span>Maintenance</span>
                </TabsTrigger>

                <TabsTrigger
                  value="visite"
                  className="flex flex-col items-center justify-center gap-1.5 text-[11px] font-medium text-muted-foreground data-[state=active]:text-purple-600 dark:data-[state=active]:text-purple-400 data-[state=active]:bg-purple-50/50 dark:data-[state=active]:bg-purple-950/20 transition-all hover:text-foreground border-b-2 border-transparent data-[state=active]:border-purple-600"
                >
                  <ClipboardCheck className="h-4.5 w-4.5" />
                  <span>Visite</span>
                </TabsTrigger>
              </TabsList>

              <div className="max-h-[500px] overflow-y-auto">
                {/* Réservations Tab Content */}
                <TabsContent
                  value="reservations"
                  className="mt-0 focus:outline-none"
                >
                  {notificationData.reservations.map((notif) => (
                    <div
                      key={notif.id}
                      className="flex items-start gap-4 p-5 hover:bg-muted/50 transition-colors cursor-pointer border-b border-border/50 last:border-0"
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400">
                        <Calendar className="h-5 w-5" />
                      </div>
                      <div className="flex-1 space-y-2">
                        <p className="text-sm font-semibold leading-none text-foreground">
                          {notif.title}
                        </p>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {notif.desc}
                        </p>
                      </div>
                      <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground whitespace-nowrap mt-1">
                        <Clock className="h-3.5 w-3.5" />
                        {notif.time}
                      </span>
                    </div>
                  ))}
                </TabsContent>

                {/* Maintenance Tab Content */}
                <TabsContent
                  value="maintenance"
                  className="mt-0 focus:outline-none"
                >
                  {notificationData.maintenance.map((notif) => (
                    <div
                      key={notif.id}
                      className="flex items-start gap-4 p-5 hover:bg-muted/50 transition-colors cursor-pointer border-b border-border/50 last:border-0"
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-600 dark:bg-orange-900/20 dark:text-orange-400">
                        <Wrench className="h-5 w-5" />
                      </div>
                      <div className="flex-1 space-y-2">
                        <p className="text-sm font-semibold leading-none text-foreground">
                          {notif.title}
                        </p>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {notif.desc}
                        </p>
                      </div>
                      <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground whitespace-nowrap mt-1">
                        <Clock className="h-3.5 w-3.5" />
                        {notif.time}
                      </span>
                    </div>
                  ))}
                </TabsContent>

                {/* Visite Tab Content */}
                <TabsContent value="visite" className="mt-0 focus:outline-none">
                  {notificationData.visite.map((notif) => (
                    <div
                      key={notif.id}
                      className="flex items-start gap-4 p-5 hover:bg-muted/50 transition-colors cursor-pointer border-b border-border/50 last:border-0"
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-purple-100 text-purple-600 dark:bg-purple-900/20 dark:text-purple-400">
                        <ClipboardCheck className="h-5 w-5" />
                      </div>
                      <div className="flex-1 space-y-2">
                        <p className="text-sm font-semibold leading-none text-foreground">
                          {notif.title}
                        </p>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {notif.desc}
                        </p>
                      </div>
                      <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground whitespace-nowrap mt-1">
                        <Clock className="h-3.5 w-3.5" />
                        {notif.time}
                      </span>
                    </div>
                  ))}
                </TabsContent>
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
