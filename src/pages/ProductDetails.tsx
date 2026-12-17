// src/pages/ProductDetails.tsx
import { useState, useEffect, useMemo, useCallback, useRef, ReactNode } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { StatCard } from "@/components/dashboard/StatCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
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
  CustomSelect,
  IconSelectOption,
} from "@/components/reusables/CustomSelect";
import { StatusBanner } from "@/components/reusables/status-banner";
import { ArticleModel, productToArticleModel } from "@/models/Product.model";
import { PermissionName } from "@/models/permissions.enum";
import { useAuthStore } from "@/store/authStore";
import { productClient } from "@/services/product.service";
import { useProductDetails } from "@/hooks/articles/useProductDetails";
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
import { Control, FieldPath, FieldValues } from "react-hook-form";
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
import { toast } from "sonner";
import { isAxiosError } from "axios";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  BarChart3,
  Building2,
  Coins,
  Filter,
  IdCard,
  Layers,
  Loader2,
  Package,
  Phone,
  RefreshCw,
  Ruler,
  Tag,
  Truck,
  User,
  UserRoundPen,
  Warehouse,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  LogIn,
  LogOut,
  Clock,
  MapPin,
  CalendarPlus,
} from "lucide-react";

type PageTab = "analytics" | "details";

function extractApiErrorMessage(err: unknown, fallback: string): string {
  if (isAxiosError(err)) {
    if (err.response?.data?.message) {
      return err.response.data.message;
    }
    if (!err.response) {
      return "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.";
    }
  }
  return err instanceof Error ? err.message : fallback;
}

// ─────────────────────────────────────────────────────────────────────────────
// Analytics tab types & helpers (moved from ProductHistory)
// ─────────────────────────────────────────────────────────────────────────────

type TabValue = "entrees" | "sorties" | "demandes" | "retours" | "calendar";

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
            : (exp.constructionSite?.name ?? exp.constructionSiteName)
              ? `Chantier: ${exp.constructionSite?.name ?? exp.constructionSiteName}`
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

// ─────────────────────────────────────────────────────────────────────────────
// Product details tab helpers (moved from ProductDetailsModal)
// ─────────────────────────────────────────────────────────────────────────────

type UseProductDetailsReturn = ReturnType<typeof useProductDetails>;

function ReadOnlyField({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string | number;
}) {
  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-2">
        {icon}
        {label}
      </Label>
      <Input value={value} disabled className="bg-muted/50" />
    </div>
  );
}

function EditableInputField<T extends FieldValues>({
  control,
  name,
  icon,
  label,
  isEditMode,
  isLoading,
  readOnlyValue,
  type,
  placeholder,
}: {
  control: Control<T>;
  name: FieldPath<T>;
  icon: ReactNode;
  label: string;
  isEditMode: boolean;
  isLoading: boolean;
  readOnlyValue: string | number;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={name} className="flex items-center gap-2">
        {icon}
        {label}
      </Label>
      {isEditMode ? (
        <FormField
          control={control}
          name={name}
          render={({ field }) => (
            <FormItem>
              <FormControl>
                <Input
                  id={name}
                  type={type}
                  placeholder={placeholder}
                  disabled={isLoading}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      ) : (
        <Input
          id={name}
          value={readOnlyValue}
          disabled
          className="bg-muted/50"
        />
      )}
    </div>
  );
}

function EditableSelectField<T extends FieldValues>({
  control,
  name,
  icon,
  label,
  isEditMode,
  isLoading,
  readOnlyValue,
  options,
  loadingOptions,
  optionsError,
  placeholderLoading,
  placeholderDefault,
  searchable,
  onSearch,
  onOpen,
  hasMore,
  isLoadingMore,
  onLoadMore,
}: {
  control: Control<T>;
  name: FieldPath<T>;
  icon: ReactNode;
  label: string;
  isEditMode: boolean;
  isLoading: boolean;
  readOnlyValue: string;
  options: IconSelectOption[];
  loadingOptions: boolean;
  optionsError: string | null;
  placeholderLoading: string;
  placeholderDefault: string;
  searchable: boolean;
  onSearch?: (query: string) => Promise<void>;
  onOpen?: () => void;
  hasMore?: boolean;
  isLoadingMore?: boolean;
  onLoadMore?: () => void;
}) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>
            {icon}
            {label}
          </FormLabel>
          {isEditMode ? (
            <>
              <FormControl>
                <CustomSelect
                  options={options}
                  value={field.value ? Number(field.value) : ""}
                  onValueChange={(val) => field.onChange(String(val))}
                  onOpen={onOpen}
                  onSearch={onSearch}
                  hasMore={hasMore}
                  isLoadingMore={isLoadingMore}
                  onLoadMore={onLoadMore}
                  placeholder={
                    loadingOptions ? placeholderLoading : placeholderDefault
                  }
                  searchable={searchable}
                  disabled={isLoading || loadingOptions}
                />
              </FormControl>
              {optionsError && (
                <p className="text-sm text-destructive">{optionsError}</p>
              )}
              <FormMessage />
            </>
          ) : (
            <Input value={readOnlyValue} disabled className="bg-muted/50" />
          )}
        </FormItem>
      )}
    />
  );
}

function EditModeToggle({
  isEditMode,
  isLoading,
  onToggle,
}: {
  isEditMode: boolean;
  isLoading: boolean;
  onToggle: (checked: boolean) => void;
}) {
  return (
    <div
      className={cn(
        "rounded-lg px-4 py-3 flex items-center justify-between border transition-colors",
        isEditMode
          ? "bg-primary/5 border-primary/20"
          : "bg-muted/50 border-border",
      )}
    >
      <div className="flex items-center gap-3">
        <Switch
          id="edit-mode"
          checked={isEditMode}
          onCheckedChange={onToggle}
          disabled={isLoading}
          className="data-[state=checked]:bg-primary"
        />
        <Label
          htmlFor="edit-mode"
          className="text-sm font-medium cursor-pointer"
        >
          Mode édition
        </Label>
      </div>
      <span
        className={cn(
          "text-xs font-medium px-2.5 py-1 rounded-md transition-colors",
          isEditMode
            ? "bg-primary/20 text-primary"
            : "bg-secondary text-secondary-foreground",
        )}
      >
        {isEditMode ? "Modification activée" : "Lecture seule"}
      </span>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Analytics tab (moved from ProductHistory)
// ─────────────────────────────────────────────────────────────────────────────

function AnalyticsTab({ productId }: { productId: number }) {
  const [activeTab, setActiveTab] = useState<TabValue>("entrees");

  // ── Entrées ───────────────────────────────────────
  const [imports, setImports] = useState<ImportResponse[]>([]);
  const [importsTotal, setImportsTotal] = useState(0);
  const [importsLoading, setImportsLoading] = useState(false);
  const [importsError, setImportsError] = useState<string | null>(null);
  const [importsPage, setImportsPage] = useState(1);
  const importsPageSize = 10;

  // ── Sorties ───────────────────────────────────────
  const [exports, setExports] = useState<any[]>([]);
  const [exportsTotal, setExportsTotal] = useState(0);
  const [exportsLoading, setExportsLoading] = useState(false);
  const [exportsError, setExportsError] = useState<string | null>(null);
  const [exportsPage, setExportsPage] = useState(1);
  const exportsPageSize = 10;

  // ── Demandes ──────────────────────────────────────
  const [requests, setRequests] = useState<ProductRequestEntity[]>([]);
  const [requestsTotal, setRequestsTotal] = useState(0);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [requestsError, setRequestsError] = useState<string | null>(null);
  const [requestsPage, setRequestsPage] = useState(1);
  const requestsPageSize = 10;

  // ── Retours ───────────────────────────────────────
  const [returns, setReturns] = useState<ReturnEntity[]>([]);
  const [returnsTotal, setReturnsTotal] = useState(0);
  const [returnsLoading, setReturnsLoading] = useState(false);
  const [returnsError, setReturnsError] = useState<string | null>(null);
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
    setImportsError(null);
    try {
      const response = await findFilteredImports({
        page,
        pageSize: importsPageSize,
        filters: { productId, confirmed: true },
      });
      setImports(response.data.items);
      setImportsTotal(response.data.total);
    } catch (err: unknown) {
      const message = extractApiErrorMessage(
        err,
        "Erreur lors du chargement des entrées",
      );
      setImportsError(message);
      toast.error("Erreur lors du chargement des entrées", {
        description: message,
      });
    } finally {
      setImportsLoading(false);
    }
  };

  const fetchExports = async (page: number) => {
    if (!productId) return;
    setExportsLoading(true);
    setExportsError(null);
    try {
      const response = await findFilteredExports({
        page,
        pageSize: exportsPageSize,
        filters: { productId, confirmed: true },
      });
      setExports(response.data.items);
      setExportsTotal(response.data.total);
    } catch (err: unknown) {
      const message = extractApiErrorMessage(
        err,
        "Erreur lors du chargement des sorties",
      );
      setExportsError(message);
      toast.error("Erreur lors du chargement des sorties", {
        description: message,
      });
    } finally {
      setExportsLoading(false);
    }
  };

  const fetchRequests = async (page: number) => {
    if (!productId) return;
    setRequestsLoading(true);
    setRequestsError(null);
    try {
      const response = await findFilteredRequests({
        page,
        pageSize: requestsPageSize,
        filters: { productId, confirmed: true },
      });
      setRequests(response.data.items);
      setRequestsTotal(response.data.total);
    } catch (err: unknown) {
      const message = extractApiErrorMessage(
        err,
        "Erreur lors du chargement des demandes",
      );
      setRequestsError(message);
      toast.error("Erreur lors du chargement des demandes", {
        description: message,
      });
    } finally {
      setRequestsLoading(false);
    }
  };

  const fetchReturns = async (page: number) => {
    if (!productId) return;
    setReturnsLoading(true);
    setReturnsError(null);
    try {
      const response = await findFilteredReturns({
        page,
        pageSize: returnsPageSize,
        filters: { productId, confirmed: true },
      });
      setReturns(response.data.items);
      setReturnsTotal(response.data.total);
    } catch (err: unknown) {
      const message = extractApiErrorMessage(
        err,
        "Erreur lors du chargement des retours",
      );
      setReturnsError(message);
      toast.error("Erreur lors du chargement des retours", {
        description: message,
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
      const response = await fetchProductCalendarMonth({
        month,
        year,
        productId,
      });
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
  const hasFetchedAllRef = useRef(false);

  useEffect(() => {
    // The initial "load everything" effect below populates all four tables so
    // the stat cards are accurate; skip the duplicate active-tab fetch.
    if (!hasFetchedAllRef.current) {
      hasFetchedAllRef.current = true;
      return;
    }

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

  // Load every table once on mount so the four stat cards show real totals
  // instead of staying at 0 until each tab is opened.
  useEffect(() => {
    fetchImports(1);
    fetchExports(1);
    fetchRequests(1);
    fetchReturns(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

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
    <div className="space-y-6">
      {/* ── Stats Cards ─────────────────────────────────── */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Entrées"
          value={String(importsTotal)}
          icon={Warehouse}
          delay={0}
          loading={importsLoading && importsTotal === 0}
        />
        <StatCard
          title="Sorties"
          value={String(exportsTotal)}
          icon={Truck}
          delay={0}
          loading={exportsLoading && exportsTotal === 0}
        />
        <StatCard
          title="Demandes"
          value={String(requestsTotal)}
          icon={Layers}
          delay={0}
          loading={requestsLoading && requestsTotal === 0}
        />
        <StatCard
          title="Retours"
          value={String(returnsTotal)}
          icon={AlertCircle}
          delay={0}
          loading={returnsLoading && returnsTotal === 0}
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
          ) : importsError ? (
            <div className="space-y-3">
              <StatusBanner
                variant="danger"
                title="Erreur de chargement des entrées"
                description={importsError}
              />
              <Button
                variant="outline"
                onClick={() => fetchImports(importsPage)}
                className="gap-2"
              >
                <RefreshCw className="h-4 w-4" />
                Réessayer
              </Button>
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
          ) : exportsError ? (
            <div className="space-y-3">
              <StatusBanner
                variant="danger"
                title="Erreur de chargement des sorties"
                description={exportsError}
              />
              <Button
                variant="outline"
                onClick={() => fetchExports(exportsPage)}
                className="gap-2"
              >
                <RefreshCw className="h-4 w-4" />
                Réessayer
              </Button>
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
                          : (exp.constructionSite?.name ??
                              exp.constructionSiteName)
                            ? `Chantier: ${exp.constructionSite?.name ?? exp.constructionSiteName}`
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
          ) : requestsError ? (
            <div className="space-y-3">
              <StatusBanner
                variant="danger"
                title="Erreur de chargement des demandes"
                description={requestsError}
              />
              <Button
                variant="outline"
                onClick={() => fetchRequests(requestsPage)}
                className="gap-2"
              >
                <RefreshCw className="h-4 w-4" />
                Réessayer
              </Button>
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
                      <TableCell>{req.constructionSite?.name ?? req.constructionSiteName ?? "—"}</TableCell>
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
          ) : returnsError ? (
            <div className="space-y-3">
              <StatusBanner
                variant="danger"
                title="Erreur de chargement des retours"
                description={returnsError}
              />
              <Button
                variant="outline"
                onClick={() => fetchReturns(returnsPage)}
                className="gap-2"
              >
                <RefreshCw className="h-4 w-4" />
                Réessayer
              </Button>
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
                      <TableCell>{ret.constructionSite?.name ?? ret.constructionSiteName ?? "—"}</TableCell>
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
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Product details tab (moved from ProductDetailsModal)
// ─────────────────────────────────────────────────────────────────────────────

function ProductDetailsTab({
  article,
  isEditMode,
  isLoading,
  error,
  hook,
}: {
  article: ArticleModel | null;
  isEditMode: boolean;
  isLoading: boolean;
  error: string | null;
  hook: UseProductDetailsReturn;
}) {
  const {
    form,
    unitOptions,
    warehouseOptions,
    categoryOptions,
    loadingUnits,
    loadingWarehouses,
    loadingCategories,
    unitsError,
    warehousesError,
    categoriesError,
    hasMoreCategories,
    loadingMoreCategories,
    handleCategoryOpen,
    handleCategorySearch,
    handleCategoryLoadMore,
    onSubmit,
  } = hook;

  return (
    <div className="space-y-6">
      {/* ── Product data (editable / read-only) ─────────── */}
      <div className="rounded-xl border border-border bg-card shadow-sm p-6">
        <h3 className="text-base font-semibold text-foreground flex items-center gap-2 mb-6">
          <Package className="h-4 w-4 text-primary" />
          Informations du produit
        </h3>

        <Form {...form}>
          <form
            id="update-product-form"
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-6"
          >
            {/* Global error banner */}
            {error && (
              <StatusBanner
                variant="danger"
                title="Erreur de modification du produit"
                description={error}
              />
            )}

            {/* Editable fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <EditableInputField
                control={form.control}
                name="name"
                icon={<Package className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Nom :"
                isEditMode={isEditMode}
                isLoading={isLoading}
                readOnlyValue={article?.name || ""}
                placeholder="Entrez le nom du produit"
              />

              <EditableInputField
                control={form.control}
                name="minimumStock"
                icon={<Package className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Stock minimum :"
                isEditMode={isEditMode}
                isLoading={isLoading}
                readOnlyValue={article?.minimumStock ?? ""}
                type="number"
                placeholder="0"
              />

              <EditableSelectField
                control={form.control}
                name="categoryId"
                icon={<Tag className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Catégorie :"
                isEditMode={isEditMode}
                isLoading={isLoading}
                readOnlyValue={article?.categoryName || ""}
                options={categoryOptions}
                loadingOptions={loadingCategories}
                optionsError={categoriesError}
                placeholderLoading="Chargement des catégories..."
                placeholderDefault="Sélectionner une catégorie"
                searchable
                onOpen={handleCategoryOpen}
                onSearch={handleCategorySearch}
                hasMore={hasMoreCategories}
                isLoadingMore={loadingMoreCategories}
                onLoadMore={handleCategoryLoadMore}
              />

              <EditableSelectField
                control={form.control}
                name="unitId"
                icon={<Ruler className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Unité :"
                isEditMode={isEditMode}
                isLoading={isLoading}
                readOnlyValue={article?.unitName || ""}
                options={unitOptions}
                loadingOptions={loadingUnits}
                optionsError={unitsError}
                placeholderLoading="Chargement des unités..."
                placeholderDefault="Sélectionner une unité"
                searchable={false}
              />
            </div>

            {/* Read-only fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ReadOnlyField
                icon={<Coins className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Prix moyen :"
                value={
                  article?.averagePrice != null
                    ? `${Number(article.averagePrice).toFixed(2)} DT`
                    : ""
                }
              />

              <ReadOnlyField
                icon={<Package className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Stock total :"
                value={article?.currentStock ?? ""}
              />
            </div>

            {/* Warehouse (full width) */}
            <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
              <EditableSelectField
                control={form.control}
                name="warehouseId"
                icon={<Building2 className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Dépôt :"
                isEditMode={isEditMode}
                isLoading={isLoading}
                readOnlyValue={article?.warehouseName || ""}
                options={warehouseOptions}
                loadingOptions={loadingWarehouses}
                optionsError={warehousesError}
                placeholderLoading="Chargement des dépôts..."
                placeholderDefault="Sélectionner un dépôt"
                searchable={false}
              />
            </div>

            {/* Save button (only in edit mode) */}
            {isEditMode && (
              <div className="flex items-center gap-3 pt-2">
                <Button
                  type="submit"
                  disabled={isLoading}
                  className="gap-2"
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <UserRoundPen className="h-4 w-4" />
                  )}
                  Modifier le produit
                </Button>
              </div>
            )}
          </form>
        </Form>
      </div>


      {/* ── Suppliers ─────────────────────────────────── */}
      <div className="rounded-xl border border-border bg-card shadow-sm p-6">
        <h3 className="text-base font-semibold text-foreground flex items-center gap-2 mb-4">
          <Truck className="h-4 w-4 text-primary" />
          Fournisseurs du produit
        </h3>

        {article?.suppliers && article.suppliers.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {article.suppliers.map((supplier) => (
              <div
                key={supplier.id}
                className="flex items-start gap-3 rounded-lg border p-4 bg-card hover:bg-accent/50 transition-colors"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
                  <User className="h-4 w-4 text-primary" />
                </div>
                <div className="flex-1 space-y-1.5">
                  <p className="text-sm font-medium leading-none">
                    {supplier.name}
                  </p>
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Phone className="h-3.5 w-3.5" />
                    {supplier.contact}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-10 text-center">
            <Truck className="h-8 w-8 text-muted-foreground/50 mb-2" />
            <p className="text-sm text-muted-foreground">
              Aucun fournisseur associé à ce produit.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main page
// ─────────────────────────────────────────────────────────────────────────────

export function ProductDetails() {
  const { id } = useParams<{ id: string }>();
  const productId = Number(id);
  const navigate = useNavigate();

  const permissions = useAuthStore((state) => state.permissions);
  const canUpdateProduct = permissions?.some(
    (p) => p.name === PermissionName.UPDATE_PRODUCT,
  );

  // ── Product data ─────────────────────────────────────
  const [article, setArticle] = useState<ArticleModel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ── Page tab ─────────────────────────────────────────
  const [pageTab, setPageTab] = useState<PageTab>("analytics");

  // ── Edit mode ────────────────────────────────────────
  const [isEditMode, setIsEditMode] = useState(false);

  // ── Fetch product ────────────────────────────────────
  const fetchProduct = useCallback(async () => {
    if (!Number.isFinite(productId) || productId <= 0) {
      setError("Identifiant de produit invalide.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await productClient.getById(productId);
      setArticle(productToArticleModel(response.data.data));
    } catch (err: unknown) {
      const message = extractApiErrorMessage(
        err,
        "Erreur lors du chargement du produit",
      );
      setError(message);
      toast.error("Impossible de charger le produit", {
        description: message,
      });
    } finally {
      setLoading(false);
    }
  }, [productId]);

  // ── Update form hook ─────────────────────────────────
  const hook = useProductDetails(article, () => {
    // On success: refetch product and exit edit mode
    fetchProduct();
    setIsEditMode(false);
  });

  const { isLoading: updateLoading } = hook;

  useEffect(() => {
    fetchProduct();
  }, [fetchProduct]);

  const handleEditToggle = (checked: boolean) => {
    setIsEditMode(checked);
    hook.setError?.(null);
  };

  // ── Loading state ────────────────────────────────────
  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Chargement du produit...
            </p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // ── Error state ──────────────────────────────────────
  if (error || !article) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <Package className="h-12 w-12 text-muted-foreground/40" />
          <div className="text-center">
            <h2 className="text-xl font-semibold text-foreground mb-1">
              Produit introuvable
            </h2>
            <p className="text-sm text-muted-foreground mb-4">
              {error ?? "Ce produit n'existe pas ou a été supprimé."}
            </p>
            <Button
              variant="outline"
              onClick={() => navigate("/products")}
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Retour à la liste
            </Button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      {/* ── Back button ─────────────────────────────────── */}
      <div className="mb-6 flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={() => navigate("/products")}
          className="gap-2 text-muted-foreground hover:text-foreground -ml-3"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux produits
        </Button>
      </div>

      {/* ── Header ──────────────────────────────────────── */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
            <Package className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              {article.name}
            </h1>
            <p className="text-muted-foreground mt-1">
              Détails et historique du produit{" "}
              <span className="font-medium">#{article.id}</span>
            </p>
          </div>
        </div>
      </div>

      {/* ── Page Tabs: Analytics / Product Details ─────── */}
      <Tabs
        value={pageTab}
        onValueChange={(v) => setPageTab(v as PageTab)}
        className="w-full"
      >
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="analytics" className="gap-2">
            <BarChart3 className="h-4 w-4" />
            Analytics
          </TabsTrigger>
          <TabsTrigger value="details" className="gap-2">
            <IdCard className="h-4 w-4" />
            Détails du produit
          </TabsTrigger>
        </TabsList>

        {/* ── Analytics tab ─────────────────────────────── */}
        <TabsContent value="analytics" className="mt-6">
          <AnalyticsTab productId={productId} />
        </TabsContent>

        {/* ── Product Details tab ───────────────────────── */}
        <TabsContent value="details" className="mt-6 space-y-6">
          {canUpdateProduct && (
            <EditModeToggle
              isEditMode={isEditMode}
              isLoading={updateLoading}
              onToggle={handleEditToggle}
            />
          )}

          <ProductDetailsTab
            article={article}
            isEditMode={isEditMode}
            isLoading={updateLoading}
            error={hook.error}
            hook={hook}
          />
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
}