import { useState, useMemo, useEffect, useCallback } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import {
  ChevronLeft,
  ChevronRight,
  LogIn,
  LogOut,
  Clock,
  MapPin,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  format,
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  isToday,
  parseISO,
} from "date-fns";
import { fr } from "date-fns/locale";
import { fetchCalendarMonth } from "@/services/calendar.service";
import type { CalendarMonthData } from "@/models/calendar.model";
import { toast } from "sonner";

// --- Types ---
type EventType = "import" | "export" | "request" | "retour";

interface CalendarEvent {
  id: string;
  title: string;
  date: Date;
  type: EventType;
  details?: string;
}

// --- Helper to map API data to CalendarEvent ---
function mapApiDataToEvents(data: CalendarMonthData): CalendarEvent[] {
  const events: CalendarEvent[] = [];

  // Map imports → "import" events
  data.imports.forEach((imp) => {
    events.push({
      id: `import-${imp.id}`,
      title: `Entrée #${imp.id}`,
      date: parseISO(imp.date),
      type: "import",
      details: imp.supplier
        ? `${imp.supplier.name}${imp.importItems.length > 0 ? ` · ${imp.importItems.length} article(s)` : ""}`
        : undefined,
    });
  });

  // Map exports → "export" events
  data.exports.forEach((exp) => {
    events.push({
      id: `export-${exp.id}`,
      title: `Sortie #${exp.id}`,
      date: parseISO(exp.date),
      type: "export",
      details:
        exp.exportType === "external"
          ? (exp.clientName ?? "Client externe")
          : exp.warehouse
            ? `Dépôt: ${exp.warehouse.name}`
            : exp.constructionSite
              ? `Chantier: ${exp.constructionSite.name}`
              : undefined,
    });
  });

  return events;
}

// --- Helper Components ---

const EventBadge = ({ type, title }: { type: EventType; title: string }) => {
  const styles = {
    import:
      "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800",
    export:
      "bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-900/30 dark:text-orange-400 dark:border-orange-800",
    request:
      "bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-400 dark:border-purple-800",
    retour:
      "bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800",
  };

  const icons = {
    import: <LogIn className="h-2.5 w-2.5 mr-1" />,
    export: <LogOut className="h-2.5 w-2.5 mr-1" />,
    request: <Clock className="h-2.5 w-2.5 mr-1" />,
    retour: <MapPin className="h-2.5 w-2.5 mr-1" />,
  };

  return (
    <div
      className={cn(
        "flex items-center text-[10px] font-medium px-1.5 py-0.5 rounded border truncate w-full mb-1",
        styles[type],
      )}
    >
      {icons[type]}
      {title}
    </div>
  );
};

export const Calendar = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch events from API whenever the displayed month changes
  useEffect(() => {
    const month = currentDate.getMonth() + 1; // 0-indexed → 1-12
    const year = currentDate.getFullYear();

    let cancelled = false;

    const loadEvents = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetchCalendarMonth({ month, year });
        if (!cancelled) {
          const mapped = mapApiDataToEvents(response.data);
          setEvents(mapped);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          const message =
            err instanceof Error
              ? err.message
              : "Erreur lors du chargement des événements";
          setError(message);
          toast.error("Impossible de charger le calendrier", {
            description: message,
          });
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    loadEvents();

    return () => {
      cancelled = true;
    };
  }, [currentDate]);

  const handlePrevMonth = () => setCurrentDate(subMonths(currentDate, 1));
  const handleNextMonth = () => setCurrentDate(addMonths(currentDate, 1));
  const handleToday = () => setCurrentDate(new Date());

  // Generate Grid Days
  const calendarDays = useMemo(() => {
    const firstDayOfMonth = startOfMonth(currentDate);
    const lastDayOfMonth = endOfMonth(currentDate);

    const daysInMonth = eachDayOfInterval({
      start: firstDayOfMonth,
      end: lastDayOfMonth,
    });

    const startDayOfWeek = firstDayOfMonth.getDay();
    const paddingDays = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1;

    const paddedDays = Array.from({ length: paddingDays }).map((_, i) => {
      const d = new Date(firstDayOfMonth);
      d.setDate(d.getDate() - (paddingDays - i));
      return { date: d, isCurrentMonth: false };
    });

    const monthDays = daysInMonth.map((d) => ({
      date: d,
      isCurrentMonth: true,
    }));

    return [...paddedDays, ...monthDays];
  }, [currentDate]);

  // Group events by date string for O(1) lookup
  const eventsByDate = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {};
    events.forEach((event) => {
      const dateKey = format(event.date, "yyyy-MM-dd");
      if (!map[dateKey]) map[dateKey] = [];
      map[dateKey].push(event);
    });
    return map;
  }, [events]);

  const weekDays = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

  return (
    <DashboardLayout>
      <div className="h-full flex flex-col space-y-6">
        {/* Header & Controls */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Calendrier
            </h1>
            <p className="text-muted-foreground mt-1">
              Calendrier globale de toute les événements
            </p>
          </div>

          <div className="flex items-center gap-2 bg-card p-1 rounded-lg border border-border shadow-sm">
            <Button
              variant="ghost"
              size="icon"
              onClick={handlePrevMonth}
              className="h-8 w-8"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              onClick={handleToday}
              className="h-8 px-3 font-medium text-sm"
            >
              Aujourd'hui
            </Button>
            <h2 className="text-lg font-semibold w-32 text-center capitalize">
              {format(currentDate, "MMMM yyyy", { locale: fr })}
            </h2>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleNextMonth}
              className="h-8 w-8"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground px-1">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
            <span>Entrée</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500"></span>
            <span>Sortie</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-500"></span>
            <span>Demande de produit</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
            <span>Retour de produit</span>
          </div>
        </div>

        {/* Loading Indicator */}
        {isLoading && (
          <div className="flex items-center justify-center py-4 text-sm text-muted-foreground">
            <div className="animate-spin h-5 w-5 border-2 border-primary border-t-transparent rounded-full mr-2" />
            Chargement du calendrier...
          </div>
        )}

        {/* Error Banner */}
        {error && !isLoading && (
          <div className="bg-destructive/10 text-destructive text-sm px-4 py-2 rounded-lg border border-destructive/20">
            {error}
          </div>
        )}

        {/* Calendar Grid */}
        <div className="flex-1 bg-card rounded-xl border border-border shadow-sm overflow-hidden flex flex-col">
          {/* Weekday Headers */}
          <div className="grid grid-cols-7 border-b border-border bg-muted/30">
            {weekDays.map((day) => (
              <div
                key={day}
                className="py-3 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="flex-1 grid grid-cols-7 auto-rows-fr bg-background">
            {calendarDays.map((dayObj, idx) => {
              const dateKey = format(dayObj.date, "yyyy-MM-dd");
              const dayEvents = eventsByDate[dateKey] || [];
              const isTodayDate = isToday(dayObj.date);

              return (
                <div
                  key={idx}
                  className={cn(
                    "group relative min-h-[120px] p-2 border-b border-r border-border/50 transition-colors hover:bg-muted/30 flex flex-col gap-1",
                    !dayObj.isCurrentMonth &&
                      "bg-muted/20 text-muted-foreground",
                    isTodayDate && "bg-blue-50/50 dark:bg-blue-950/10",
                  )}
                >
                  {/* Date Number */}
                  <div
                    className={cn(
                      "flex h-7 w-7 items-center justify-center rounded-full text-sm font-medium mb-1 ml-auto",
                      isTodayDate &&
                        "bg-primary text-primary-foreground shadow-sm",
                    )}
                  >
                    {format(dayObj.date, "d")}
                  </div>

                  {/* Events List */}
                  <div className="flex-1 flex flex-col gap-1 overflow-hidden">
                    {dayEvents.slice(0, 3).map((event) => (
                      <EventBadge
                        key={event.id}
                        type={event.type}
                        title={event.title}
                      />
                    ))}
                    {dayEvents.length > 3 && (
                      <div className="text-[10px] text-muted-foreground font-medium pl-1">
                        +{dayEvents.length - 3} plus
                      </div>
                    )}
                  </div>

                  {/* Hover Effect Overlay */}
                  <div className="absolute inset-0 ring-2 ring-primary/20 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity rounded-lg" />
                </div>
              );
            })}
          </div>
        </div>

        {/* Empty state when no events and not loading */}
        {!isLoading && !error && events.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            Aucune entrée ou sortie pour ce mois.
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
