// src/pages/ProductHistory.tsx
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
  Warehouse,
  Package,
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
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isToday,
  parseISO,
} from "date-fns";
import { fr } from "date-fns/locale";
import { findFilteredImports } from "@/services/import-export.service";
import { findFilteredExports } from "@/services/export.service";
import { findFilteredRequests } from "@/services/request.service";
import { findFilteredReturns } from "@/services/return.service";
import { fetchProductCalendarMonth } from "@/services/calendar.service";
import type { ImportResponse } from "@/models/import-export.dtos";
import type {
  ProductRequestEntity,
  PaginatedProductRequests,
} from "@/models/request.model";
import type { ReturnEntity, PaginatedReturns } from "@/models/return.model";
import type { CalendarMonthData } from "@/models/calendar.model";
import { toast } from "sonner";



type TabValue = "entrees" | "sorties" | "demandes" | "retours" | "calendar";

// --- Calendar types and helpers (same as Calendar page) ---
type EventType = "import" | "export" | "request" | "retour" | "event";

interface CalendarEvent {
  id: string;
  title: string;
  date: Date;
  type: EventType;
  details?: string;
}

function mapApiDataToEvents(data: CalendarMonthData): CalendarEvent[] {
  const events: CalendarEvent[] = [];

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

  data.events?.forEach((ev) => {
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

export function ProductHistory() {
  const { id } = useParams<{ id: string }>();
  const productId = Number(id);
  const [activeTab, setActiveTab] = useState<TabValue>("entrees");

  // ── Entrées ───────────────────────────────────────
  const [imports, setImports] = useState<ImportResponse[]>([]);
  const [importsTotal, setImportsTotal] = useState(0);
  const [importsLoading, setImportsLoading] = useState(false);
  const [importsPage, setImportsPage] = useState(1);
  const importsPageSize = 10;

  // ── Sorties ───────────────────────────────────────
  const [exports, setExports] = useState<any[]>([]);
  const [exportsTotal, setExportsTotal] = useState(0);
  const [exportsLoading, setExportsLoading] = useState(false);
  const [exportsPage, setExportsPage] = useState(1);
  const exportsPageSize = 10;

  // ── Demandes ──────────────────────────────────────
  const [requests, setRequests] = useState<ProductRequestEntity[]>([]);
  const [requestsTotal, setRequestsTotal] = useState(0);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [requestsPage, setRequestsPage] = useState(1);
  const requestsPageSize = 10;

  // ── Retours ───────────────────────────────────────
  const [returns, setReturns] = useState<ReturnEntity[]>([]);
  const [returnsTotal, setReturnsTotal] = useState(0);
  const [returnsLoading, setReturnsLoading] = useState(false);
  const [returnsPage, setReturnsPage] = useState(1);
  const returnsPageSize = 10;

  // ── Calendar ──────────────────────────────────────
  const [calendarCurrentDate, setCalendarCurrentDate] = useState(new Date());
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [calendarError, setCalendarError] = useState<string | null>(null);

  // Fetch functions for tables
  const fetchImports = async (page: number) => {
    if (!productId) return;
    setImportsLoading(true);
    try {
      const response = await findFilteredImports({
        page,
        pageSize: importsPageSize,
        filters: { productId, confirmed: true },
      });
      setImports(response.data.items);
      setImportsTotal(response.data.total);
    } catch (err: any) {
      toast.error("Erreur lors du chargement des entrées", {
        description: err?.message,
      });
    } finally {
      setImportsLoading(false);
    }
  };

  const fetchExports = async (page: number) => {
    if (!productId) return;
    setExportsLoading(true);
    try {
      const response = await findFilteredExports({
        page,
        pageSize: exportsPageSize,
        filters: { productId, confirmed: true },
      });
      setExports(response.data.items);
      setExportsTotal(response.data.total);
    } catch (err: any) {
      toast.error("Erreur lors du chargement des sorties", {
        description: err?.message,
      });
    } finally {
      setExportsLoading(false);
    }
  };

  const fetchRequests = async (page: number) => {
    if (!productId) return;
    setRequestsLoading(true);
    try {
      const response = await findFilteredRequests({
        page,
        pageSize: requestsPageSize,
        filters: { productId, confirmed: true },
      });
      setRequests(response.data.items);
      setRequestsTotal(response.data.total);
    } catch (err: any) {
      toast.error("Erreur lors du chargement des demandes", {
        description: err?.message,
      });
    } finally {
      setRequestsLoading(false);
    }
  };

  const fetchReturns = async (page: number) => {
    if (!productId) return;
    setReturnsLoading(true);
    try {
      const response = await findFilteredReturns({
        page,
        pageSize: returnsPageSize,
        filters: { productId, confirmed: true },
      });
      setReturns(response.data.items);
      setReturnsTotal(response.data.total);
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
      const response = await fetchProductCalendarMonth({ month, year, productId });
      const mapped = mapApiDataToEvents(response.data);
      setCalendarEvents(mapped);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Erreur lors du chargement du calendrier";
      setCalendarError(message);
      toast.error("Impossible de charger le calendrier", {
        description: message,
      });
    } finally {
      setCalendarLoading(false);
    }
  }, [calendarCurrentDate, productId]);

  // Load data when tab changes or page changes
  useEffect(() => {
    switch (activeTab) {
      case "entrees":
        fetchImports(importsPage);
        break;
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
  }, [
    activeTab,
    importsPage,
    exportsPage,
    requestsPage,
    returnsPage,
    fetchCalendarEvents,
  ]);

  const handleTabChange = (value: string) => {
    setActiveTab(value as TabValue);
    if (value === "entrees") setImportsPage(1);
    if (value === "sorties") setExportsPage(1);
    if (value === "demandes") setRequestsPage(1);
    if (value === "retours") setReturnsPage(1);
  };

  const totalImportPages = Math.ceil(importsTotal / importsPageSize);
  const totalExportPages = Math.ceil(exportsTotal / exportsPageSize);
  const totalRequestPages = Math.ceil(requestsTotal / requestsPageSize);
  const totalReturnPages = Math.ceil(returnsTotal / returnsPageSize);

  // Calendar navigation
  const handlePrevMonth = () =>
    setCalendarCurrentDate(subMonths(calendarCurrentDate, 1));
  const handleNextMonth = () =>
    setCalendarCurrentDate(addMonths(calendarCurrentDate, 1));
  const handleToday = () => setCalendarCurrentDate(new Date());

  const calendarDays = useMemo(() => {
    const firstDayOfMonth = startOfMonth(calendarCurrentDate);
    const lastDayOfMonth = endOfMonth(calendarCurrentDate);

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
  }, [calendarCurrentDate]);

  const eventsByDate = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {};
    calendarEvents.forEach((event) => {
      const dateKey = format(event.date, "yyyy-MM-dd");
      if (!map[dateKey]) map[dateKey] = [];
      map[dateKey].push(event);
    });
    return map;
  }, [calendarEvents]);

  const weekDays = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

  return (
    <DashboardLayout>
      {/* ── Header ──────────────────────────────────────── */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Historique du produit
          </h1>
          <p className="text-muted-foreground mt-1">
            Mouvements du produit{" "}
            <span className="font-medium">#{productId}</span>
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

      {/* ── Stats Cards ─────────────────────────────────── */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
        <StatCard
          title="Entrées"
          value={String(importsTotal)}
          icon={Warehouse}
          delay={0}
        />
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

      {/* ── Tabs ────────────────────────────────────────── */}
      <Tabs
        value={activeTab}
        onValueChange={handleTabChange}
        className="w-full"
      >
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="entrees" className="gap-2">
            <Warehouse className="h-4 w-4" /> Entrées
          </TabsTrigger>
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

        {/* ── Entrées Tab ─────────────────────────── */}
        <TabsContent value="entrees" className="mt-6 space-y-4">
          {importsLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : imports.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Package className="mx-auto h-8 w-8 mb-2 opacity-50" />
              <p>Aucune entrée trouvée pour ce produit.</p>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>N° Entrée</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Fournisseur</TableHead>
                    <TableHead>Magasinier</TableHead>
                    <TableHead>Produits</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {imports.map((imp) => (
                    <TableRow key={imp.id}>
                      <TableCell className="font-medium">#{imp.id}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {format(parseISO(imp.date), "dd MMM yyyy", {
                          locale: fr,
                        })}
                      </TableCell>
                      <TableCell>{imp.supplier?.name ?? "—"}</TableCell>
                      <TableCell>
                        {imp.account
                          ? `${imp.account.firstname} ${imp.account.lastname}`
                          : "—"}
                      </TableCell>
                      <TableCell>
                        {imp.importItems?.length ?? 0} article(s)
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      onClick={() => setImportsPage((p) => Math.max(1, p - 1))}
                      className={cn(
                        importsPage === 1 && "pointer-events-none opacity-50",
                      )}
                    />
                  </PaginationItem>
                  {Array.from(
                    { length: totalImportPages },
                    (_, i) => i + 1,
                  ).map((page) => (
                    <PaginationItem key={page}>
                      <PaginationLink
                        onClick={() => setImportsPage(page)}
                        isActive={page === importsPage}
                      >
                        {page}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <PaginationNext
                      onClick={() =>
                        setImportsPage((p) => Math.min(totalImportPages, p + 1))
                      }
                      className={cn(
                        importsPage === totalImportPages &&
                          "pointer-events-none opacity-50",
                      )}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </>
          )}
        </TabsContent>

        {/* ── Sorties Tab ─────────────────────────── */}
        <TabsContent value="sorties" className="mt-6 space-y-4">
          {exportsLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : exports.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Truck className="mx-auto h-8 w-8 mb-2 opacity-50" />
              <p>Aucune sortie trouvée pour ce produit.</p>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>N° Sortie</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Destination</TableHead>
                    <TableHead>Magasinier</TableHead>
                    <TableHead>Produits</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {exports.map((exp) => {
                    const destination =
                      exp.exportType === "external"
                        ? (exp.clientName ?? "Client externe")
                        : exp.warehouse
                          ? `Dépôt: ${exp.warehouse.name}`
                          : exp.constructionSite
                            ? `Chantier: ${exp.constructionSite.name}`
                            : "—";
                    return (
                      <TableRow key={exp.id}>
                        <TableCell className="font-medium">#{exp.id}</TableCell>
                        <TableCell className="whitespace-nowrap">
                          {format(parseISO(exp.date), "dd MMM yyyy", {
                            locale: fr,
                          })}
                        </TableCell>
                        <TableCell>
                          {exp.exportType === "external"
                            ? "Externe"
                            : exp.exportType === "to-warehouse"
                              ? "Dépôt"
                              : exp.exportType === "to-construction-site"
                                ? "Chantier"
                                : exp.exportType}
                        </TableCell>
                        <TableCell>{destination}</TableCell>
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

        {/* ── Demandes Tab ────────────────────────── */}
        <TabsContent value="demandes" className="mt-6 space-y-4">
          {requestsLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : requests.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Layers className="mx-auto h-8 w-8 mb-2 opacity-50" />
              <p>Aucune demande trouvée pour ce produit.</p>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>N° Demande</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Chantier</TableHead>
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
                      <TableCell>{req.constructionSite?.name ?? "—"}</TableCell>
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

        {/* ── Retours Tab ─────────────────────────── */}
        <TabsContent value="retours" className="mt-6 space-y-4">
          {returnsLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : returns.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <AlertCircle className="mx-auto h-8 w-8 mb-2 opacity-50" />
              <p>Aucun retour trouvé pour ce produit.</p>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>N° Retour</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Chantier</TableHead>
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
                      <TableCell>{ret.constructionSite?.name ?? "—"}</TableCell>
                      <TableCell>
                        {ret.account
                          ? `${ret.account.firstname} ${ret.account.lastname}`
                          : "—"}
                      </TableCell>
                      <TableCell>
                        {ret.transporterName ? (
                          <span>
                            {ret.transporterName} ({ret.transporterMatricule})
                          </span>
                        ) : (
                          "—"
                        )}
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

        {/* ── Calendar Tab ────────────────────────── */}
        <TabsContent value="calendar" className="mt-6">
          <div className="space-y-4">
            {/* Calendar controls */}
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
              <div className="hidden sm:flex gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  Entrée
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-orange-500"></span>
                  Sortie
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-purple-500"></span>
                  Demande
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-red-500"></span>
                  Retour
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                  Événement
                </span>
              </div>
            </div>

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
                  Aucun événement pour ce produit ce mois-ci.
                </div>
              )}
          </div>
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
}
