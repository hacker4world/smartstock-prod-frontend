// src/pages/Calendar.tsx
import { useState, useMemo, useEffect, useCallback } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  ChevronLeft,
  ChevronRight,
  LogIn,
  LogOut,
  Clock,
  MapPin,
  CalendarPlus,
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
  isToday,
  parseISO,
} from "date-fns";
import { fr } from "date-fns/locale";
import { fetchGlobalCalendarMonth } from "@/services/calendar.service";
import type { CalendarMonthData } from "@/models/calendar.model";
import { toast } from "sonner";
import { createCustomEvent } from "@/services/event.service";
import { useNavigate, useSearchParams } from "react-router-dom";

// --- Types ---
type EventType = "import" | "export" | "request" | "retour" | "event";

interface CalendarEvent {
  id: string;
  title: string;
  date: Date;
  type: EventType;
  details?: string;
  confirmed?: boolean; // <-- NEW
}

// --- Helper to map API data to CalendarEvent (now includes custom events) ---
function mapApiDataToEvents(data: CalendarMonthData): CalendarEvent[] {
  const events: CalendarEvent[] = [];

  data.imports.forEach((imp) => {
    events.push({
      id: `import-${imp.id}`,
      title: `Entrée #${imp.id}`,
      date: parseISO(imp.date),
      type: "import",
      confirmed: imp.confirmed, // <-- NEW
      details: imp.supplier
        ? `${imp.supplier.name}${imp.importItems.length > 0 ? ` · ${imp.importItems.length} article(s)` : ""}`
        : undefined,
    });
  });

  data.exports.forEach((exp) => {
    events.push({
      id: `export-${exp.id}`,
      title: `Sortie #${exp.id}`,
      date: parseISO(exp.date),
      type: "export",
      confirmed: exp.confirmed, // <-- NEW
      details:
        exp.exportType === "external"
          ? (exp.clientName ?? "Client externe")
          : exp.warehouse
            ? `Dépôt: ${exp.warehouse.name}`
            : (exp.constructionSite?.name ?? exp.constructionSiteName)
              ? `Chantier: ${exp.constructionSite?.name ?? exp.constructionSiteName}`
              : undefined,
    });
  });

  data.requests?.forEach((req) => {
    events.push({
      id: `request-${req.id}`,
      title: `Demande #${req.id}`,
      date: parseISO(req.date),
      type: "request",
      confirmed: req.confirmed, // <-- NEW
      details: req.constructionSite?.name ?? req.constructionSiteName ?? "",
    });
  });

  data.returns?.forEach((ret) => {
    events.push({
      id: `retour-${ret.id}`,
      title: `Retour #${ret.id}`,
      date: parseISO(ret.date),
      type: "retour",
      confirmed: ret.confirmed, // <-- NEW
      details: ret.constructionSite?.name ?? ret.constructionSiteName ?? "",
    });
  });

  data.events?.forEach((ev) => {
    events.push({
      id: `event-${ev.id}`,
      title: ev.name,
      date: parseISO(ev.date),
      type: "event",
      details: ev.description,
      // no confirmed for custom events
    });
  });

  return events;
}

const EventBadge = ({
  type,
  title,
  onClick,
}: {
  type: EventType;
  title: string;
  onClick?: () => void;
}) => {
  const styles = {
    import:
      "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800",
    export:
      "bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-900/30 dark:text-orange-400 dark:border-orange-800",
    request:
      "bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-400 dark:border-purple-800",
    retour:
      "bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800",
    event:
      "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800",
  };

  const icons = {
    import: <LogIn className="h-2.5 w-2.5 mr-1" />,
    export: <LogOut className="h-2.5 w-2.5 mr-1" />,
    request: <Clock className="h-2.5 w-2.5 mr-1" />,
    retour: <MapPin className="h-2.5 w-2.5 mr-1" />,
    event: <CalendarPlus className="h-2.5 w-2.5 mr-1" />,
  };

  const isClickable = onClick != null;

  return (
    <div
      onClick={onClick}
      className={cn(
        "flex items-center text-[10px] font-medium px-1.5 py-0.5 rounded border truncate w-full mb-1",
        styles[type],
        isClickable &&
          "cursor-pointer hover:brightness-95 hover:shadow-sm transition-all",
      )}
      role={isClickable ? "button" : undefined}
      tabIndex={isClickable ? 0 : undefined}
      onKeyDown={
        isClickable
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
    >
      {icons[type]}
      {title}
    </div>
  );
};

// --- New Event Modal Component ---
interface NewEventModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void; // to refresh events
}

function NewEventModal({ open, onOpenChange, onSuccess }: NewEventModalProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!name.trim() || !date) return;
    setIsSubmitting(true);
    try {
      await createCustomEvent({
        name: name.trim(),
        description: description.trim(),
        date: date, // ISO date string yyyy-MM-dd
      });
      setName("");
      setDescription("");
      setDate(format(new Date(), "yyyy-MM-dd"));
      onOpenChange(false);
      onSuccess();
    } catch (err: any) {
      toast.error("Erreur", {
        description: err?.message || "Impossible de créer l'événement",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nouvel événement</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="event-name">Nom</Label>
            <Input
              id="event-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nom de l'événement"
              disabled={isSubmitting}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="event-description">Description</Label>
            <Textarea
              id="event-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description (facultatif)"
              rows={3}
              disabled={isSubmitting}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="event-date">Date</Label>
            <Input
              id="event-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              disabled={isSubmitting}
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Annuler
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting || !name.trim() || !date}
          >
            {isSubmitting ? "Création..." : "Créer"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// --- Main Calendar Page ---
export const Calendar = () => {
  const [searchParams] = useSearchParams();
  const [currentDate, setCurrentDate] = useState(() => {
    const dateParam = searchParams.get("date");
    if (dateParam) {
      const parsed = parseISO(dateParam);
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    return new Date();
  });
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showNewEventModal, setShowNewEventModal] = useState(false);

  // Memoized fetch function so we can call it on demand
  const fetchEvents = useCallback(async () => {
    const month = currentDate.getMonth() + 1;
    const year = currentDate.getFullYear();

    setIsLoading(true);
    setError(null);
    try {
      const response = await fetchGlobalCalendarMonth({ month, year });
      const mapped = mapApiDataToEvents(response.data);
      setEvents(mapped);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Erreur lors du chargement des événements";
      setError(message);
      toast.error("Impossible de charger le calendrier", {
        description: message,
      });
    } finally {
      setIsLoading(false);
    }
  }, [currentDate]);

  // Fetch on month change
  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const handlePrevMonth = () => setCurrentDate(subMonths(currentDate, 1));
  const handleNextMonth = () => setCurrentDate(addMonths(currentDate, 1));

  const navigate = useNavigate();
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

  const handleEventClick = useCallback(
    (event: CalendarEvent) => {
      // Custom events are not clickable
      if (event.type === "event") return;

      // Extract numeric ID from the composite id (e.g., "import-42" → "42")
      const numericId = event.id.replace(/^\w+-/, "");

      const isConfirmed = event.confirmed ?? false;

      const routeMap: Record<string, string> = {
        import: isConfirmed
          ? `/imports/confirmed/${numericId}`
          : `/imports/pending/${numericId}`,
        export: isConfirmed
          ? `/exports/confirmed/${numericId}`
          : `/exports/pending/${numericId}`,
        request: isConfirmed
          ? `/article-requests/confirmed-requests/details/${numericId}`
          : `/article-requests/pending-requests/${numericId}`,
        retour: isConfirmed
          ? `/article-returns/confirmed-returns/${numericId}`
          : `/article-returns/pending-returns/${numericId}`,
      };

      const path = routeMap[event.type];
      if (path) {
        navigate(path);
      }
    },
    [navigate],
  );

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
              Calendrier global de tous les événements
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => setShowNewEventModal(true)}
              className="gap-2"
            >
              <CalendarPlus className="h-4 w-4" />
              Nouvel événement
            </Button>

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
        </div>

        {/* Legend – updated with event */}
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
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
            <span>Événement</span>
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
                        onClick={
                          event.type !== "event"
                            ? () => handleEventClick(event)
                            : undefined
                        }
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

        {/* Empty state */}
        {!isLoading && !error && events.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            Aucune entrée, sortie ou événement pour ce mois.
          </div>
        )}

        {/* New Event Modal */}
        <NewEventModal
          open={showNewEventModal}
          onOpenChange={setShowNewEventModal}
          onSuccess={fetchEvents}
        />
      </div>
    </DashboardLayout>
  );
};

export default Calendar;
