// src/pages/ConstructionSiteHistory.tsx
import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { StatCard } from "@/components/dashboard/StatCard";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  AlertCircle,
  ArrowDown,
  Filter,
  Layers,
  Truck,
  Loader2,
  Calendar as CalendarIcon,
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
  parseISO,
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isToday,
} from "date-fns";
import { fr } from "date-fns/locale";
import {
  getSiteExports,
  getSiteReturns,
  getSiteRequests,
} from "@/services/construction-site.service";
import { fetchSiteCalendarMonth } from "@/services/calendar.service";
import type { CalendarMonthData } from "@/models/calendar.model";
import { toast } from "sonner";

// ── Calendar types & helpers ───────────────────────
type EventType = "import" | "export" | "request" | "retour" | "event";

interface CalendarEvent {
  id: string;
  title: string;
  date: Date;
  type: EventType;
  details?: string;
}

function mapApiDataToEvents(data: any): CalendarEvent[] {
  const events: CalendarEvent[] = [];

  // The site calendar endpoint doesn't return imports or custom events,
  // but we keep optional chaining for safety.
  data.imports?.forEach((imp: any) => {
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
  data.exports?.forEach((exp: any) => {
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
  data.requests?.forEach((req: any) => {
    events.push({
      id: `request-${req.id}`,
      title: `Demande #${req.id}`,
      date: parseISO(req.date),
      type: "request",
      details: req.constructionSite?.name ?? "",
    });
  });
  data.returns?.forEach((ret: any) => {
    events.push({
      id: `retour-${ret.id}`,
      title: `Retour #${ret.id}`,
      date: parseISO(ret.date),
      type: "retour",
      details: ret.constructionSite?.name ?? "",
    });
  });
  data.events?.forEach((ev: any) => {
    events.push({
      id: `event-${ev.id}`,
      title: ev.name,
      date: parseISO(ev.date),
      type: "event",
      details: ev.description,
    });
  });

  return events;
}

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

// ── Main component ──────────────────────────────────
type TabValue = "sorties" | "demandes" | "retours" | "calendar";

export function ConstructionSiteHistory() {
  const { id } = useParams<{ id: string }>();
  const siteId = Number(id);
  const [activeTab, setActiveTab] = useState<TabValue>("sorties");

  // ── Table states ─────────────────────────────────
  const [exports, setExports] = useState<any[]>([]);
  const [exportsTotal, setExportsTotal] = useState(0);
  const [exportsLoading, setExportsLoading] = useState(false);
  const [exportsPage, setExportsPage] = useState(1);
  const exportsPageSize = 10;

  const [requests, setRequests] = useState<any[]>([]);
  const [requestsTotal, setRequestsTotal] = useState(0);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [requestsPage, setRequestsPage] = useState(1);
  const requestsPageSize = 10;

  const [returns, setReturns] = useState<any[]>([]);
  const [returnsTotal, setReturnsTotal] = useState(0);
  const [returnsLoading, setReturnsLoading] = useState(false);
  const [returnsPage, setReturnsPage] = useState(1);
  const returnsPageSize = 10;

  // ── Calendar state ──────────────────────────────
  const [calendarCurrentDate, setCalendarCurrentDate] = useState(new Date());
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [calendarError, setCalendarError] = useState<string | null>(null);

  // ── Fetch functions ──────────────────────────────
  const fetchExports = async (page: number) => {
    if (!siteId) return;
    setExportsLoading(true);
    try {
      const response = await getSiteExports(siteId, page, exportsPageSize);
      setExports(response.items);
      setExportsTotal(response.total);
    } catch (err: any) {
      toast.error("Erreur lors du chargement des sorties", {
        description: err?.message,
      });
    } finally {
      setExportsLoading(false);
    }
  };

  const fetchRequests = async (page: number) => {
    if (!siteId) return;
    setRequestsLoading(true);
    try {
      const response = await getSiteRequests(siteId, page, requestsPageSize);
      setRequests(response.items);
      setRequestsTotal(response.total);
    } catch (err: any) {
      toast.error("Erreur lors du chargement des demandes", {
        description: err?.message,
      });
    } finally {
      setRequestsLoading(false);
    }
  };

  const fetchReturns = async (page: number) => {
    if (!siteId) return;
    setReturnsLoading(true);
    try {
      const response = await getSiteReturns(siteId, page, returnsPageSize);
      setReturns(response.items);
      setReturnsTotal(response.total);
    } catch (err: any) {
      toast.error("Erreur lors du chargement des retours", {
        description: err?.message,
      });
    } finally {
      setReturnsLoading(false);
    }
  };

  const fetchCalendarEvents = useCallback(async () => {
    const month = calendarCurrentDate.getMonth() + 1;
    const year = calendarCurrentDate.getFullYear();
    setCalendarLoading(true);
    setCalendarError(null);
    try {
      const response = await fetchSiteCalendarMonth({
        month,
        year,
        constructionSiteId: siteId,
      });
      const mapped = mapApiDataToEvents(response.data);
      setCalendarEvents(mapped);
    } catch (err: any) {
      const msg = err?.message ?? "Erreur inconnue";
      setCalendarError(msg);
      toast.error("Impossible de charger le calendrier", { description: msg });
    } finally {
      setCalendarLoading(false);
    }
  }, [calendarCurrentDate, siteId]);

  // ── Effects ──────────────────────────────────────
  useEffect(() => {
    switch (activeTab) {
      case "sorties":
        fetchExports(exportsPage);
        break;
      case "demandes":
        fetchRequests(requestsPage);
        break;
      case "retours":
        fetchReturns(returnsPage);
        break;
      case "calendar":
        fetchCalendarEvents();
        break;
    }
  }, [activeTab, exportsPage, requestsPage, returnsPage, fetchCalendarEvents]);

  const handleTabChange = (value: string) => {
    setActiveTab(value as TabValue);
    if (value === "sorties") setExportsPage(1);
    if (value === "demandes") setRequestsPage(1);
    if (value === "retours") setReturnsPage(1);
  };

  const totalExportPages = Math.ceil(exportsTotal / exportsPageSize);
  const totalRequestPages = Math.ceil(requestsTotal / requestsPageSize);
  const totalReturnPages = Math.ceil(returnsTotal / returnsPageSize);

  // ── Calendar helpers ─────────────────────────────
  const handlePrevMonth = () =>
    setCalendarCurrentDate(subMonths(calendarCurrentDate, 1));
  const handleNextMonth = () =>
    setCalendarCurrentDate(addMonths(calendarCurrentDate, 1));
  const handleToday = () => setCalendarCurrentDate(new Date());

  const calendarDays = useMemo(() => {
    const firstDay = startOfMonth(calendarCurrentDate);
    const lastDay = endOfMonth(calendarCurrentDate);
    const daysInMonth = eachDayOfInterval({ start: firstDay, end: lastDay });
    const startDayOfWeek = firstDay.getDay();
    const paddingDays = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1;
    const paddedDays = Array.from({ length: paddingDays }).map((_, i) => {
      const d = new Date(firstDay);
      d.setDate(d.getDate() - (paddingDays - i));
      return { date: d, isCurrentMonth: false };
    });
    const monthDays = daysInMonth.map((d) => ({
      date: d,
      isCurrentMonth: true,
    }));
    return [...paddedDays, ...monthDays];
  }, [calendarCurrentDate]);

  const eventsByDate = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {};
    calendarEvents.forEach((event) => {
      const key = format(event.date, "yyyy-MM-dd");
      if (!map[key]) map[key] = [];
      map[key].push(event);
    });
    return map;
  }, [calendarEvents]);

  const weekDays = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Historique du chantier
          </h1>
          <p className="text-muted-foreground mt-1">
            Mouvements du chantier{" "}
            <span className="font-medium">#{siteId}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="gap-2 border-border h-10 shadow-sm"
          >
            <Filter className="h-4 w-4" />
            Filtres avancés
          </Button>
          <Button variant="outline" className="gap-2 h-10 shadow-sm">
            <ArrowDown className="h-4 w-4" />
            Exporter historique
          </Button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 md:grid-cols-3 mb-8">
        <StatCard
          title="Sorties"
          value={String(exportsTotal)}
          icon={Truck}
          delay={0}
        />
        <StatCard
          title="Demandes"
          value={String(requestsTotal)}
          icon={Layers}
          delay={0}
        />
        <StatCard
          title="Retours"
          value={String(returnsTotal)}
          icon={AlertCircle}
          delay={0}
        />
      </div>

      {/* Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={handleTabChange}
        className="w-full"
      >
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="sorties" className="gap-2">
            <Truck className="h-4 w-4" /> Sorties
          </TabsTrigger>
          <TabsTrigger value="demandes" className="gap-2">
            <Layers className="h-4 w-4" /> Demandes
          </TabsTrigger>
          <TabsTrigger value="retours" className="gap-2">
            <AlertCircle className="h-4 w-4" /> Retours
          </TabsTrigger>
          <TabsTrigger value="calendar" className="gap-2">
            <CalendarIcon className="h-4 w-4" /> Calendrier
          </TabsTrigger>
        </TabsList>

        {/* Sorties Tab */}
        <TabsContent value="sorties" className="mt-6 space-y-4">
          {exportsLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : exports.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Truck className="mx-auto h-8 w-8 mb-2 opacity-50" />
              <p>Aucune sortie trouvée pour ce chantier.</p>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>N° Sortie</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Magasinier</TableHead>
                    <TableHead>Produits</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {exports.map((exp) => {
                    const typeLabel =
                      exp.exportType === "to-construction-site"
                        ? "Chantier"
                        : exp.exportType === "to-warehouse"
                          ? "Dépôt"
                          : "Externe";
                    return (
                      <TableRow key={exp.id}>
                        <TableCell className="font-medium">#{exp.id}</TableCell>
                        <TableCell className="whitespace-nowrap">
                          {format(parseISO(exp.date), "dd MMM yyyy", {
                            locale: fr,
                          })}
                        </TableCell>
                        <TableCell>{typeLabel}</TableCell>
                        <TableCell>
                          {exp.account
                            ? `${exp.account.firstname} ${exp.account.lastname}`
                            : "—"}
                        </TableCell>
                        <TableCell>
                          {exp.exportItems?.length ?? 0} article(s)
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      onClick={() => setExportsPage((p) => Math.max(1, p - 1))}
                      className={cn(
                        exportsPage === 1 && "pointer-events-none opacity-50",
                      )}
                    />
                  </PaginationItem>
                  {Array.from(
                    { length: totalExportPages },
                    (_, i) => i + 1,
                  ).map((page) => (
                    <PaginationItem key={page}>
                      <PaginationLink
                        onClick={() => setExportsPage(page)}
                        isActive={page === exportsPage}
                      >
                        {page}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <PaginationNext
                      onClick={() =>
                        setExportsPage((p) => Math.min(totalExportPages, p + 1))
                      }
                      className={cn(
                        exportsPage === totalExportPages &&
                          "pointer-events-none opacity-50",
                      )}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </>
          )}
        </TabsContent>

        {/* Demandes Tab */}
        <TabsContent value="demandes" className="mt-6 space-y-4">
          {requestsLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : requests.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Layers className="mx-auto h-8 w-8 mb-2 opacity-50" />
              <p>Aucune demande trouvée pour ce chantier.</p>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>N° Demande</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Demandeur</TableHead>
                    <TableHead>Produits</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {requests.map((req) => (
                    <TableRow key={req.id}>
                      <TableCell className="font-medium">#{req.id}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {format(parseISO(req.date), "dd MMM yyyy", {
                          locale: fr,
                        })}
                      </TableCell>
                      <TableCell>
                        {req.account
                          ? `${req.account.firstname} ${req.account.lastname}`
                          : "—"}
                      </TableCell>
                      <TableCell>
                        {req.requestItems?.length ?? 0} article(s)
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      onClick={() => setRequestsPage((p) => Math.max(1, p - 1))}
                      className={cn(
                        requestsPage === 1 && "pointer-events-none opacity-50",
                      )}
                    />
                  </PaginationItem>
                  {Array.from(
                    { length: totalRequestPages },
                    (_, i) => i + 1,
                  ).map((page) => (
                    <PaginationItem key={page}>
                      <PaginationLink
                        onClick={() => setRequestsPage(page)}
                        isActive={page === requestsPage}
                      >
                        {page}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <PaginationNext
                      onClick={() =>
                        setRequestsPage((p) =>
                          Math.min(totalRequestPages, p + 1),
                        )
                      }
                      className={cn(
                        requestsPage === totalRequestPages &&
                          "pointer-events-none opacity-50",
                      )}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </>
          )}
        </TabsContent>

        {/* Retours Tab */}
        <TabsContent value="retours" className="mt-6 space-y-4">
          {returnsLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : returns.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <AlertCircle className="mx-auto h-8 w-8 mb-2 opacity-50" />
              <p>Aucun retour trouvé pour ce chantier.</p>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>N° Retour</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Demandeur</TableHead>
                    <TableHead>Transporteur</TableHead>
                    <TableHead>Produits</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {returns.map((ret) => (
                    <TableRow key={ret.id}>
                      <TableCell className="font-medium">#{ret.id}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {format(parseISO(ret.date), "dd MMM yyyy", {
                          locale: fr,
                        })}
                      </TableCell>
                      <TableCell>
                        {ret.account
                          ? `${ret.account.firstname} ${ret.account.lastname}`
                          : "—"}
                      </TableCell>
                      <TableCell>
                        {ret.transporterName
                          ? `${ret.transporterName} (${ret.transporterMatricule})`
                          : "—"}
                      </TableCell>
                      <TableCell>
                        {ret.returnItems?.length ?? 0} article(s)
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      onClick={() => setReturnsPage((p) => Math.max(1, p - 1))}
                      className={cn(
                        returnsPage === 1 && "pointer-events-none opacity-50",
                      )}
                    />
                  </PaginationItem>
                  {Array.from(
                    { length: totalReturnPages },
                    (_, i) => i + 1,
                  ).map((page) => (
                    <PaginationItem key={page}>
                      <PaginationLink
                        onClick={() => setReturnsPage(page)}
                        isActive={page === returnsPage}
                      >
                        {page}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <PaginationNext
                      onClick={() =>
                        setReturnsPage((p) => Math.min(totalReturnPages, p + 1))
                      }
                      className={cn(
                        returnsPage === totalReturnPages &&
                          "pointer-events-none opacity-50",
                      )}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </>
          )}
        </TabsContent>

        {/* Calendar Tab */}
        <TabsContent value="calendar" className="mt-6">
          <div className="space-y-4">
            {/* Controls */}
            <div className="flex items-center justify-between">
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
                  {format(calendarCurrentDate, "MMMM yyyy", { locale: fr })}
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
              {/* Legend */}
              <div className="hidden sm:flex gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-orange-500"></span>{" "}
                  Sortie
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-purple-500"></span>{" "}
                  Demande
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-red-500"></span>{" "}
                  Retour
                </span>
              </div>
            </div>

            {/* Loading / Error */}
            {calendarLoading && (
              <div className="flex justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            )}
            {calendarError && !calendarLoading && (
              <div className="bg-destructive/10 text-destructive text-sm px-4 py-2 rounded-lg border border-destructive/20">
                {calendarError}
              </div>
            )}

            {/* Calendar Grid */}
            {!calendarLoading && !calendarError && (
              <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden flex flex-col">
                <div className="grid grid-cols-7 border-b border-border bg-muted/30">
                  {weekDays.map((day) => (
                    <div
                      key={day}
                      className="py-2 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider"
                    >
                      {day}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7 auto-rows-fr bg-background">
                  {calendarDays.map((dayObj, idx) => {
                    const dateKey = format(dayObj.date, "yyyy-MM-dd");
                    const dayEvents = eventsByDate[dateKey] || [];
                    const isTodayDate = isToday(dayObj.date);
                    return (
                      <div
                        key={idx}
                        className={cn(
                          "group relative min-h-[100px] p-1 border-b border-r border-border/50 transition-colors hover:bg-muted/30 flex flex-col gap-0.5",
                          !dayObj.isCurrentMonth &&
                            "bg-muted/20 text-muted-foreground",
                          isTodayDate && "bg-blue-50/50 dark:bg-blue-950/10",
                        )}
                      >
                        <div
                          className={cn(
                            "flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium mb-0.5 ml-auto",
                            isTodayDate &&
                              "bg-primary text-primary-foreground shadow-sm",
                          )}
                        >
                          {format(dayObj.date, "d")}
                        </div>
                        <div className="flex-1 flex flex-col gap-0.5 overflow-hidden">
                          {dayEvents.slice(0, 3).map((event) => (
                            <EventBadge
                              key={event.id}
                              type={event.type}
                              title={event.title}
                            />
                          ))}
                          {dayEvents.length > 3 && (
                            <div className="text-[9px] text-muted-foreground font-medium pl-1">
                              +{dayEvents.length - 3} plus
                            </div>
                          )}
                        </div>
                        <div className="absolute inset-0 ring-2 ring-primary/20 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity rounded-lg" />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {!calendarLoading &&
              !calendarError &&
              calendarEvents.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  Aucun événement pour ce chantier ce mois-ci.
                </div>
              )}
          </div>
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
}
