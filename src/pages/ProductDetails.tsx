// src/pages/ProductDetails.tsx
import {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
  ReactNode,
} from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { NotFound } from "@/pages/NotFound";
import { isNotFoundError, isValidId } from "@/lib/api-error";
import { StatCard } from "@/components/dashboard/StatCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { CustomSelect } from "@/components/reusables/CustomSelect";
import { StatusBanner } from "@/components/reusables/status-banner";
import { WarehouseMultiSelect } from "@/components/reusables/WarehouseMultiSelect";
import {
  ProductFormActions,
  ProductFormSection,
  ProductSummaryCard,
  ProductSummaryRow,
} from "@/components/reusables/ProductFormLayout";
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
} from "@/models/request.model";
import type { ReturnEntity } from "@/models/return.model";
import type { CalendarMonthData } from "@/models/calendar.model";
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
  ArrowLeft,
  Building2,
  Calendar as CalendarIcon,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Coins,
  IdCard,
  Info,
  Layers,
  Loader2,
  LogIn,
  LogOut,
  MapPin,
  Package,
  Percent,
  Phone,
  RefreshCw,
  Ruler,
  Tag,
  Truck,
  User,
  UserRoundPen,
  Warehouse,
} from "lucide-react";

type PageTab = "informations" | "modify";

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

function formatNumber(value: number, maximumFractionDigits = 0): string {
  const safe = Number(value ?? 0);
  if (!Number.isFinite(safe)) return "0";
  return safe.toLocaleString("fr-FR", { maximumFractionDigits });
}

function formatPrice(value: number): string {
  const safe = Number(value ?? 0);
  if (!Number.isFinite(safe)) return "0,00 DT";
  return `${safe.toLocaleString("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} DT`;
}

function formatDateTime(value: string | null): string {
  if (!value) return "—";
  const parsed = parseISO(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return format(parsed, "dd MMMM yyyy 'à' HH:mm", { locale: fr });
}

// ─────────────────────────────────────────────────────────────────────────────
// Vital product data helpers
// ─────────────────────────────────────────────────────────────────────────────

function getStockStatus(article: ArticleModel) {
  if (article.currentStock <= 0) {
    return {
      label: "Rupture de stock",
      dot: "bg-red-500",
      className:
        "border-red-200 bg-red-50 text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-400",
    };
  }
  if (article.currentStock < article.minimumStock) {
    return {
      label: "Stock faible",
      dot: "bg-amber-500",
      className:
        "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-400",
    };
  }
  return {
    label: "Stock disponible",
    dot: "bg-emerald-500",
    className:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-400",
  };
}

function VitalTile({
  icon,
  label,
  value,
  hint,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-border/70 bg-background p-4 shadow-sm">
      <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {icon}
        {label}
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <span className="flex items-center gap-2 text-sm text-muted-foreground">
        {icon}
        {label}
      </span>
      <span className="text-right text-sm font-medium text-foreground">
        {value}
      </span>
    </div>
  );
}

function ProductOverview({ article }: { article: ArticleModel }) {
  const status = getStockStatus(article);
  const unitSuffix = article.unitName ? ` ${article.unitName}` : "";
  const tvaLabel =
    article.tvaAmount != null
      ? `${formatNumber(article.tvaAmount, 2)} %`
      : "Non définie";
  const stockValue =
    Number(article.averagePrice ?? 0) * Number(article.currentStock ?? 0);

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-border/70 bg-muted/30 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
            <ClipboardList className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Données vitales du produit
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Vue d'ensemble du stock, de la tarification et du classement.
            </p>
          </div>
        </div>
        <span
          className={cn(
            "inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium",
            status.className,
          )}
        >
          <span className={cn("h-1.5 w-1.5 rounded-full", status.dot)} />
          {status.label}
        </span>
      </div>

      <div className="space-y-6 p-6">
        {/* Key metrics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <VitalTile
            icon={<Package className="h-3.5 w-3.5" />}
            label="Stock total"
            value={`${formatNumber(article.currentStock)}${unitSuffix}`}
            hint={`Valeur estimée : ${formatPrice(stockValue)}`}
          />
          <VitalTile
            icon={<ClipboardList className="h-3.5 w-3.5" />}
            label="Stock minimum"
            value={`${formatNumber(article.minimumStock)}${unitSuffix}`}
            hint="Seuil d'alerte de réapprovisionnement"
          />
          <VitalTile
            icon={<Coins className="h-3.5 w-3.5" />}
            label="Prix moyen"
            value={formatPrice(Number(article.averagePrice ?? 0))}
            hint="Prix moyen d'entrée"
          />
          <VitalTile
            icon={<Percent className="h-3.5 w-3.5" />}
            label="TVA"
            value={tvaLabel}
            hint="Taux de TVA applicable"
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Classification & metadata */}
          <div className="rounded-xl border border-border/70 bg-background p-5">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
              <Tag className="h-4 w-4 text-primary" />
              Classification
            </h3>
            <div className="divide-y divide-border/60">
              <DetailRow
                icon={<Tag className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Catégorie"
                value={article.categoryName || "Non définie"}
              />
              <DetailRow
                icon={<Ruler className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Unité"
                value={article.unitName || "Non définie"}
              />
              <DetailRow
                icon={<Percent className="h-3.5 w-3.5 text-muted-foreground" />}
                label="TVA"
                value={tvaLabel}
              />
              <DetailRow
                icon={<Package className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Stock total"
                value={`${formatNumber(article.currentStock)}${unitSuffix}`}
              />
              <DetailRow
                icon={
                  <CalendarIcon className="h-3.5 w-3.5 text-muted-foreground" />
                }
                label="Créé le"
                value={formatDateTime(article.createdAt)}
              />
              <DetailRow
                icon={
                  <CalendarIcon className="h-3.5 w-3.5 text-muted-foreground" />
                }
                label="Dernière modification"
                value={formatDateTime(article.updatedAt)}
              />
            </div>
          </div>

          {/* Stock per warehouse */}
          <div className="rounded-xl border border-border/70 bg-background p-5">
            <div className="mb-2 flex items-center justify-between gap-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Warehouse className="h-4 w-4 text-primary" />
                Stock par dépôt
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                {article.warehouses.length} dépôt
                {article.warehouses.length > 1 ? "s" : ""}
              </span>
            </div>

            {article.warehouses.length > 0 ? (
              <div className="space-y-2.5 pt-2">
                {article.warehouses.map((warehouse) => (
                  <div
                    key={warehouse.warehouseId}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-card px-3.5 py-3 shadow-sm"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Building2 className="h-4 w-4" />
                      </div>
                      <span className="truncate text-sm font-medium text-foreground">
                        {warehouse.warehouseName || "Dépôt"}
                      </span>
                    </div>
                    <span className="shrink-0 text-sm font-semibold text-foreground">
                      {formatNumber(warehouse.stock)}
                      {unitSuffix}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-2 flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-8 text-center">
                <Warehouse className="mb-2 h-7 w-7 text-muted-foreground/50" />
                <p className="text-sm text-muted-foreground">
                  Aucun dépôt associé à ce produit.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Suppliers */}
        <div className="rounded-xl border border-border/70 bg-background p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Truck className="h-4 w-4 text-primary" />
              Fournisseurs du produit
            </h3>
            <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
              {article.suppliers.length} fournisseur
              {article.suppliers.length > 1 ? "s" : ""}
            </span>
          </div>

          {article.suppliers.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {article.suppliers.map((supplier) => (
                <div
                  key={supplier.id}
                  className="flex items-start gap-3 rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary/30 hover:bg-accent/40"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <User className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="truncate text-sm font-medium leading-none text-foreground">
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
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-8 text-center">
              <Truck className="mb-2 h-7 w-7 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">
                Aucun fournisseur associé à ce produit.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Relationships tabs (entrées, sorties, demandes, retours, calendrier)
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

function RelationLoadingCard() {
  return (
    <div className="flex items-center justify-center rounded-xl border border-border bg-card py-12 shadow-sm">
      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
    </div>
  );
}

function RelationEmptyCard({
  icon,
  message,
}: {
  icon: ReactNode;
  message: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card py-12 text-center shadow-sm">
      <div className="mb-2 text-muted-foreground/50">{icon}</div>
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}

function RelationErrorCard({
  title,
  description,
  onRetry,
}: {
  title: string;
  description: string;
  onRetry: () => void;
}) {
  return (
    <div className="space-y-3 rounded-xl border border-border bg-card p-5 shadow-sm">
      <StatusBanner variant="danger" title={title} description={description} />
      <Button variant="outline" onClick={onRetry} className="gap-2">
        <RefreshCw className="h-4 w-4" />
        Réessayer
      </Button>
    </div>
  );
}

function RelationTableCard({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      {children}
    </div>
  );
}

function ProductRelationsTab({ productId }: { productId: number }) {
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

  const tabTriggerClass =
    "gap-2 rounded-lg py-2 text-xs font-medium data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm sm:text-sm";

  return (
    <div className="space-y-5">
      {/* ── Stat cards ─────────────────────────────────── */}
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

      {/* ── Relationship tabs ──────────────────────────── */}
      <Tabs
        value={activeTab}
        onValueChange={handleTabChange}
        className="w-full"
      >
        <TabsList className="grid h-auto w-full grid-cols-2 gap-1 rounded-xl bg-muted/60 p-1 sm:grid-cols-3 lg:grid-cols-5">
          <TabsTrigger value="entrees" className={tabTriggerClass}>
            <Warehouse className="h-4 w-4" /> Entrées
          </TabsTrigger>
          <TabsTrigger value="sorties" className={tabTriggerClass}>
            <Truck className="h-4 w-4" /> Sorties
          </TabsTrigger>
          <TabsTrigger value="demandes" className={tabTriggerClass}>
            <Layers className="h-4 w-4" /> Demandes
          </TabsTrigger>
          <TabsTrigger value="retours" className={tabTriggerClass}>
            <AlertCircle className="h-4 w-4" /> Retours
          </TabsTrigger>
          <TabsTrigger value="calendar" className={tabTriggerClass}>
            <CalendarIcon className="h-4 w-4" /> Calendrier
          </TabsTrigger>
        </TabsList>

        {/* ── Entrées Tab ─────────────────────────── */}
        <TabsContent value="entrees" className="mt-5 space-y-4">
          {importsLoading ? (
            <RelationLoadingCard />
          ) : importsError ? (
            <RelationErrorCard
              title="Erreur de chargement des entrées"
              description={importsError}
              onRetry={() => fetchImports(importsPage)}
            />
          ) : imports.length === 0 ? (
            <RelationEmptyCard
              icon={<Package className="h-8 w-8" />}
              message="Aucune entrée trouvée pour ce produit."
            />
          ) : (
            <>
              <RelationTableCard>
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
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
                          {format(parseISO(imp.date), "dd MMMM yyyy", {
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
              </RelationTableCard>

              {totalImportPages > 1 && (
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        onClick={() =>
                          setImportsPage((p) => Math.max(1, p - 1))
                        }
                        className={cn(
                          importsPage === 1 &&
                            "pointer-events-none opacity-50",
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
                          setImportsPage((p) =>
                            Math.min(totalImportPages, p + 1),
                          )
                        }
                        className={cn(
                          importsPage === totalImportPages &&
                            "pointer-events-none opacity-50",
                        )}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              )}
            </>
          )}
        </TabsContent>

        {/* ── Sorties Tab ─────────────────────────── */}
        <TabsContent value="sorties" className="mt-5 space-y-4">
          {exportsLoading ? (
            <RelationLoadingCard />
          ) : exportsError ? (
            <RelationErrorCard
              title="Erreur de chargement des sorties"
              description={exportsError}
              onRetry={() => fetchExports(exportsPage)}
            />
          ) : exports.length === 0 ? (
            <RelationEmptyCard
              icon={<Truck className="h-8 w-8" />}
              message="Aucune sortie trouvée pour ce produit."
            />
          ) : (
            <>
              <RelationTableCard>
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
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
                          <TableCell className="font-medium">
                            #{exp.id}
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            {format(parseISO(exp.date), "dd MMMM yyyy", {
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
              </RelationTableCard>

              {totalExportPages > 1 && (
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        onClick={() =>
                          setExportsPage((p) => Math.max(1, p - 1))
                        }
                        className={cn(
                          exportsPage === 1 &&
                            "pointer-events-none opacity-50",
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
                          setExportsPage((p) =>
                            Math.min(totalExportPages, p + 1),
                          )
                        }
                        className={cn(
                          exportsPage === totalExportPages &&
                            "pointer-events-none opacity-50",
                        )}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              )}
            </>
          )}
        </TabsContent>

        {/* ── Demandes Tab ────────────────────────── */}
        <TabsContent value="demandes" className="mt-5 space-y-4">
          {requestsLoading ? (
            <RelationLoadingCard />
          ) : requestsError ? (
            <RelationErrorCard
              title="Erreur de chargement des demandes"
              description={requestsError}
              onRetry={() => fetchRequests(requestsPage)}
            />
          ) : requests.length === 0 ? (
            <RelationEmptyCard
              icon={<Layers className="h-8 w-8" />}
              message="Aucune demande trouvée pour ce produit."
            />
          ) : (
            <>
              <RelationTableCard>
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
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
                          {format(parseISO(req.date), "dd MMMM yyyy", {
                            locale: fr,
                          })}
                        </TableCell>
                        <TableCell>
                          {req.constructionSite?.name ??
                            req.constructionSiteName ??
                            "—"}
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
              </RelationTableCard>

              {totalRequestPages > 1 && (
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        onClick={() =>
                          setRequestsPage((p) => Math.max(1, p - 1))
                        }
                        className={cn(
                          requestsPage === 1 &&
                            "pointer-events-none opacity-50",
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
              )}
            </>
          )}
        </TabsContent>

        {/* ── Retours Tab ─────────────────────────── */}
        <TabsContent value="retours" className="mt-5 space-y-4">
          {returnsLoading ? (
            <RelationLoadingCard />
          ) : returnsError ? (
            <RelationErrorCard
              title="Erreur de chargement des retours"
              description={returnsError}
              onRetry={() => fetchReturns(returnsPage)}
            />
          ) : returns.length === 0 ? (
            <RelationEmptyCard
              icon={<AlertCircle className="h-8 w-8" />}
              message="Aucun retour trouvé pour ce produit."
            />
          ) : (
            <>
              <RelationTableCard>
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                      <TableHead>N° Retour</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Chantier</TableHead>
                      <TableHead>Demandeur</TableHead>
                      <TableHead>Chauffeur</TableHead>
                      <TableHead>Produits</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {returns.map((ret) => (
                      <TableRow key={ret.id}>
                        <TableCell className="font-medium">#{ret.id}</TableCell>
                        <TableCell className="whitespace-nowrap">
                          {format(parseISO(ret.date), "dd MMMM yyyy", {
                            locale: fr,
                          })}
                        </TableCell>
                        <TableCell>
                          {ret.constructionSite?.name ??
                            ret.constructionSiteName ??
                            "—"}
                        </TableCell>
                        <TableCell>
                          {ret.account
                            ? `${ret.account.firstname} ${ret.account.lastname}`
                            : "—"}
                        </TableCell>
                        <TableCell>
                          {ret.transporterName ? (
                            <span>
                              {ret.transporterName} (
                              {ret.transporterMatricule})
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
              </RelationTableCard>

              {totalReturnPages > 1 && (
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        onClick={() =>
                          setReturnsPage((p) => Math.max(1, p - 1))
                        }
                        className={cn(
                          returnsPage === 1 &&
                            "pointer-events-none opacity-50",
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
                          setReturnsPage((p) =>
                            Math.min(totalReturnPages, p + 1),
                          )
                        }
                        className={cn(
                          returnsPage === totalReturnPages &&
                            "pointer-events-none opacity-50",
                        )}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              )}
            </>
          )}
        </TabsContent>

        {/* ── Calendar Tab ────────────────────────── */}
        <TabsContent value="calendar" className="mt-5">
          <div className="space-y-4">
            {/* Calendar controls */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 rounded-xl border border-border bg-card p-1 shadow-sm">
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
                  className="h-8 px-3 text-sm font-medium"
                >
                  Aujourd'hui
                </Button>
                <h2 className="w-32 text-center text-lg font-semibold capitalize">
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
              <div className="hidden gap-3 text-xs text-muted-foreground sm:flex">
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                  Entrée
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-orange-500"></span>
                  Sortie
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-purple-500"></span>
                  Demande
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-red-500"></span>
                  Retour
                </span>
              </div>
            </div>

            {calendarLoading && <RelationLoadingCard />}
            {calendarError && !calendarLoading && (
              <StatusBanner
                variant="danger"
                title="Erreur de chargement du calendrier"
                description={calendarError}
              />
            )}

            {!calendarLoading && !calendarError && (
              <div className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                <div className="grid grid-cols-7 border-b border-border bg-muted/30">
                  {weekDays.map((day) => (
                    <div
                      key={day}
                      className="py-2 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                    >
                      {day}
                    </div>
                  ))}
                </div>
                <div className="grid auto-rows-fr grid-cols-7 bg-background">
                  {calendarDays.map((dayObj, idx) => {
                    const dateKey = format(dayObj.date, "yyyy-MM-dd");
                    const dayEvents = eventsByDate[dateKey] || [];
                    const isTodayDate = isToday(dayObj.date);

                    return (
                      <div
                        key={idx}
                        className={cn(
                          "group relative flex min-h-[100px] flex-col gap-0.5 border-b border-r border-border/50 p-1 transition-colors hover:bg-muted/30",
                          !dayObj.isCurrentMonth &&
                            "bg-muted/20 text-muted-foreground",
                          isTodayDate && "bg-blue-50/50 dark:bg-blue-950/10",
                        )}
                      >
                        <div
                          className={cn(
                            "ml-auto mb-0.5 flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium",
                            isTodayDate &&
                              "bg-primary text-primary-foreground shadow-sm",
                          )}
                        >
                          {format(dayObj.date, "d")}
                        </div>
                        <div className="flex flex-1 flex-col gap-0.5 overflow-hidden">
                          {dayEvents.slice(0, 3).map((event) => (
                            <EventBadge
                              key={event.id}
                              type={event.type}
                              title={event.title}
                            />
                          ))}
                          {dayEvents.length > 3 && (
                            <div className="pl-1 text-[9px] font-medium text-muted-foreground">
                              +{dayEvents.length - 3} plus
                            </div>
                          )}
                        </div>
                        <div className="pointer-events-none absolute inset-0 rounded-lg opacity-0 ring-2 ring-primary/20 transition-opacity group-hover:opacity-100" />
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

function ProductInformationsTab({
  productId,
  article,
}: {
  productId: number;
  article: ArticleModel;
}) {
  return (
    <div className="space-y-8">
      <ProductOverview article={article} />
      <ProductRelationsTab productId={productId} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Modify tab (form aligned with the create product page)
// ─────────────────────────────────────────────────────────────────────────────

type UseProductDetailsReturn = ReturnType<typeof useProductDetails>;

function ProductModifyTab({
  article,
  canUpdate,
  isLoading,
  error,
  hook,
}: {
  article: ArticleModel;
  canUpdate: boolean;
  isLoading: boolean;
  error: string | null;
  hook: UseProductDetailsReturn;
}) {
  const {
    form,
    unitOptions,
    warehouseOptions,
    categoryOptions,
    tvaOptions,
    loadingUnits,
    loadingWarehouses,
    loadingCategories,
    loadingTvas,
    unitsError,
    warehousesError,
    categoriesError,
    tvasError,
    hasMoreCategories,
    loadingMoreCategories,
    handleCategoryOpen,
    handleCategorySearch,
    handleCategoryLoadMore,
    onSubmit,
    revertToArticle,
  } = hook;

  const isDisabled = isLoading || !canUpdate;
  const unitSuffix = article.unitName ? ` ${article.unitName}` : "";

  const watchedName = form.watch("name");
  const watchedStock = form.watch("minimumStock");
  const watchedUnitId = form.watch("unitId");
  const watchedCategoryId = form.watch("categoryId");
  const watchedTvaId = form.watch("tvaId");
  const watchedWarehouseIds = form.watch("warehouseIds") ?? [];

  const resolveLabel = (
    options: { value: string | number; label: string }[],
    value?: string,
  ) => {
    if (!value) return "";
    return (
      options.find((option) => String(option.value) === String(value))?.label ??
      ""
    );
  };

  const selectedUnitLabel = resolveLabel(unitOptions, watchedUnitId);
  const selectedCategoryLabel = resolveLabel(categoryOptions, watchedCategoryId);
  const selectedTvaLabel = resolveLabel(tvaOptions, watchedTvaId);

  const selectedWarehouses = warehouseOptions.filter((option) =>
    watchedWarehouseIds.includes(String(option.value)),
  );
  const selectedWarehouseLabel = selectedWarehouses.length
    ? `${selectedWarehouses.length} dépôt${
        selectedWarehouses.length > 1 ? "s" : ""
      } · ${selectedWarehouses.map((w) => w.label).join(", ")}`
    : "";

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        {!canUpdate && (
          <div className="mb-6">
            <StatusBanner
              variant="warning"
              title="Mode lecture seule"
              description="Vous n'avez pas la permission de modifier ce produit."
            />
          </div>
        )}

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          {/* ── Main form column ────────────────────────── */}
          <div className="space-y-6">
            {/* Global error banner */}
            {error && (
              <StatusBanner
                variant="danger"
                title="Erreur de modification du produit"
                description={error}
              />
            )}

            {/* 1. General information */}
            <ProductFormSection
              step="01"
              icon={<Package className="h-5 w-5" />}
              title="Informations générales"
              description="Identifiez le produit et définissez son seuil d'alerte de stock."
            >
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem className="md:col-span-2">
                      <FormLabel className="flex items-center gap-2">
                        <Package className="h-3.5 w-3.5 text-muted-foreground" />
                        Nom du produit
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Entrez le nom du produit"
                          disabled={isDisabled}
                          className="h-11"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="minimumStock"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        <ClipboardList className="h-3.5 w-3.5 text-muted-foreground" />
                        Stock minimum
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="0"
                          disabled={isDisabled}
                          className="h-11"
                          {...field}
                        />
                      </FormControl>
                      <p className="text-xs text-muted-foreground">
                        Quantité minimale avant déclenchement d'une alerte de
                        réapprovisionnement.
                      </p>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="tvaId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        <Percent className="h-3.5 w-3.5 text-muted-foreground" />
                        TVA
                      </FormLabel>
                      <FormControl>
                        <CustomSelect
                          options={tvaOptions}
                          value={field.value ? Number(field.value) : ""}
                          onValueChange={(val) => field.onChange(String(val))}
                          placeholder={
                            loadingTvas
                              ? "Chargement des TVA..."
                              : "Sélectionner une TVA"
                          }
                          searchable={false}
                          disabled={isDisabled || loadingTvas}
                          className="h-11"
                        />
                      </FormControl>
                      {tvasError && (
                        <p className="text-sm text-destructive">{tvasError}</p>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </ProductFormSection>

            {/* 2. Classification */}
            <ProductFormSection
              step="02"
              icon={<Tag className="h-5 w-5" />}
              title="Classification"
              description="Choisissez l'unité de mesure et la catégorie du produit."
            >
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="unitId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        <Ruler className="h-3.5 w-3.5 text-muted-foreground" />
                        Unité
                      </FormLabel>
                      <FormControl>
                        <CustomSelect
                          options={unitOptions}
                          value={field.value ? Number(field.value) : ""}
                          onValueChange={(val) => field.onChange(String(val))}
                          placeholder={
                            loadingUnits
                              ? "Chargement des unités..."
                              : "Sélectionner une unité"
                          }
                          searchable={false}
                          disabled={isDisabled || loadingUnits}
                          className="h-11"
                        />
                      </FormControl>
                      {unitsError && (
                        <p className="text-sm text-destructive">{unitsError}</p>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="categoryId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                        Catégorie
                      </FormLabel>
                      <FormControl>
                        <CustomSelect
                          options={categoryOptions}
                          value={field.value ? Number(field.value) : ""}
                          onValueChange={(val) => field.onChange(String(val))}
                          onOpen={handleCategoryOpen}
                          onSearch={handleCategorySearch}
                          hasMore={hasMoreCategories}
                          isLoadingMore={loadingMoreCategories}
                          isLoading={loadingCategories}
                          error={categoriesError}
                          onLoadMore={handleCategoryLoadMore}
                          placeholder={
                            loadingCategories
                              ? "Chargement des catégories..."
                              : "Sélectionner une catégorie"
                          }
                          searchable
                          disabled={isDisabled || loadingCategories}
                          className="h-11"
                        />
                      </FormControl>
                      {categoriesError && (
                        <p className="text-sm text-destructive">
                          {categoriesError}
                        </p>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </ProductFormSection>

            {/* 3. Warehouses */}
            <ProductFormSection
              step="03"
              icon={<Warehouse className="h-5 w-5" />}
              title="Dépôts associés"
              description="Recherchez et sélectionnez les dépôts où ce produit sera disponible."
            >
              <FormField
                control={form.control}
                name="warehouseIds"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center justify-between gap-3">
                      <FormLabel className="flex items-center gap-2">
                        <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                        Dépôts
                      </FormLabel>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-2.5 py-0.5 text-xs font-medium text-primary">
                        <Layers className="h-3 w-3" />
                        {(field.value ?? []).length} sélectionné
                        {(field.value ?? []).length > 1 ? "s" : ""}
                      </span>
                    </div>
                    <FormControl>
                      <WarehouseMultiSelect
                        options={warehouseOptions}
                        value={field.value ?? []}
                        onChange={field.onChange}
                        loading={loadingWarehouses}
                        error={warehousesError}
                        disabled={isDisabled || loadingWarehouses}
                      />
                    </FormControl>
                    <div className="flex items-start gap-2 rounded-lg border border-border/70 bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground">
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                      <p>
                        Retirer un dépôt supprime son association au produit.
                        Le stock global actuel ({formatNumber(article.currentStock)}
                        {unitSuffix}) reste inchangé.
                      </p>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </ProductFormSection>

            {/* Actions */}
            <ProductFormActions
              note={
                canUpdate
                  ? "Tous les champs sont obligatoires."
                  : "Vous n'avez pas la permission de modifier ce produit."
              }
            >
              {canUpdate && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={revertToArticle}
                    disabled={isDisabled}
                    className="h-11 px-6"
                  >
                    Annuler
                  </Button>
                  <Button
                    type="submit"
                    disabled={isDisabled}
                    className="h-11 gap-2 px-6 shadow-sm"
                  >
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <UserRoundPen className="h-4 w-4" />
                    )}
                    Enregistrer les modifications
                  </Button>
                </>
              )}
            </ProductFormActions>
          </div>

          {/* ── Summary sidebar ─────────────────────────── */}
          <aside className="lg:sticky lg:top-6">
            <ProductSummaryCard>
              <ProductSummaryRow
                icon={<Package className="h-3.5 w-3.5" />}
                label="Nom"
                value={watchedName?.trim()}
                placeholder="Non renseigné"
              />
              <ProductSummaryRow
                icon={<ClipboardList className="h-3.5 w-3.5" />}
                label="Stock minimum"
                value={watchedStock ? String(watchedStock) : ""}
                placeholder="Non renseigné"
              />
              <ProductSummaryRow
                icon={<Percent className="h-3.5 w-3.5" />}
                label="TVA"
                value={selectedTvaLabel}
                placeholder="Non renseignée"
              />
              <ProductSummaryRow
                icon={<Ruler className="h-3.5 w-3.5" />}
                label="Unité"
                value={selectedUnitLabel}
                placeholder="Non renseignée"
              />
              <ProductSummaryRow
                icon={<Tag className="h-3.5 w-3.5" />}
                label="Catégorie"
                value={selectedCategoryLabel}
                placeholder="Non renseignée"
              />
              <ProductSummaryRow
                icon={<Building2 className="h-3.5 w-3.5" />}
                label="Dépôts"
                value={selectedWarehouseLabel}
                placeholder="Aucun dépôt"
              />
              <ProductSummaryRow
                icon={<Coins className="h-3.5 w-3.5" />}
                label="Stock actuel"
                value={`${formatNumber(article.currentStock)}${unitSuffix}`}
                placeholder="—"
              />
              <ProductSummaryRow
                icon={<Coins className="h-3.5 w-3.5" />}
                label="Prix moyen"
                value={formatPrice(Number(article.averagePrice ?? 0))}
                placeholder="—"
              />
            </ProductSummaryCard>

            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3.5 text-sm text-primary">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <p className="text-xs leading-relaxed text-foreground/80">
                Le stock actuel et le prix moyen sont mis à jour automatiquement
                par les entrées et les sorties.
              </p>
            </div>
          </aside>
        </div>
      </form>
    </Form>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main page
// ─────────────────────────────────────────────────────────────────────────────

export function ProductDetails() {
  const { id } = useParams<{ id: string }>();
  const productId = Number(id);
  const navigate = useNavigate();
  const location = useLocation();

  const permissions = useAuthStore((state) => state.permissions);
  const canUpdateProduct = Boolean(
    permissions?.some((p) => p.name === PermissionName.UPDATE_PRODUCT),
  );

  // ── Product data ─────────────────────────────────────
  const [article, setArticle] = useState<ArticleModel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  // ── Page tab ─────────────────────────────────────────
  // Allows deep-linking straight to the edit form (e.g. from the product list)
  // via `/product/:id?tab=modify`.
  const [pageTab, setPageTab] = useState<PageTab>(() =>
    new URLSearchParams(location.search).get("tab") === "modify"
      ? "modify"
      : "informations",
  );

  // ── Fetch product ────────────────────────────────────
  const fetchProduct = useCallback(async () => {
    if (!isValidId(productId)) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    setNotFound(false);
    setLoading(true);
    setError(null);
    try {
      const response = await productClient.getById(productId);
      setArticle(productToArticleModel(response.data.data));
    } catch (err: unknown) {
      if (isNotFoundError(err)) {
        setNotFound(true);
        return;
      }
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
    fetchProduct();
  });

  useEffect(() => {
    fetchProduct();
  }, [fetchProduct]);

  // ── Loading state ────────────────────────────────────
  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex min-h-[60vh] items-center justify-center">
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

  // ── Not found state ──────────────────────────────────
  if (notFound) {
    return <NotFound />;
  }

  // ── Error state ──────────────────────────────────────
  if (error || !article) {
    return (
      <DashboardLayout>
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
          <Package className="h-12 w-12 text-muted-foreground/40" />
          <div className="text-center">
            <h2 className="mb-1 text-xl font-semibold text-foreground">
              Produit introuvable
            </h2>
            <p className="mb-4 text-sm text-muted-foreground">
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

  const status = getStockStatus(article);
  const unitSuffix = article.unitName ? ` ${article.unitName}` : "";

  return (
    <DashboardLayout>
      {/* ── Back button ─────────────────────────────────── */}
      <div className="mb-6 flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={() => navigate("/products")}
          className="-ml-3 gap-2 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux produits
        </Button>
      </div>

      {/* ── Header ──────────────────────────────────────── */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
            <Package className="h-7 w-7" />
          </div>
          <div className="min-w-0">
            <p className="mb-0.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Produits / Fiche produit
            </p>
            <h1 className="truncate text-3xl font-bold tracking-tight text-foreground">
              {article.name}
            </h1>
            <p className="mt-1 text-muted-foreground">
              Détails et historique du produit{" "}
              <span className="font-medium text-foreground">
                #{article.id}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground shadow-sm">
            <Package className="h-3.5 w-3.5 text-primary" />
            Stock : {formatNumber(article.currentStock)}
            {unitSuffix}
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium",
              status.className,
            )}
          >
            <span className={cn("h-1.5 w-1.5 rounded-full", status.dot)} />
            {status.label}
          </span>
        </div>
      </div>

      {/* ── Page Tabs: Informations / Modifier ──────────── */}
      <Tabs
        value={pageTab}
        onValueChange={(v) => setPageTab(v as PageTab)}
        className="w-full"
      >
        <TabsList className="grid h-auto w-full max-w-md grid-cols-2 gap-1 rounded-xl bg-muted/70 p-1">
          <TabsTrigger
            value="informations"
            className="gap-2 rounded-lg py-2 data-[state=active]:bg-background data-[state=active]:shadow-sm"
          >
            <IdCard className="h-4 w-4" />
            Informations
          </TabsTrigger>
          <TabsTrigger
            value="modify"
            className="gap-2 rounded-lg py-2 data-[state=active]:bg-background data-[state=active]:shadow-sm"
          >
            <UserRoundPen className="h-4 w-4" />
            Modifier
          </TabsTrigger>
        </TabsList>

        {/* ── Informations tab ──────────────────────────── */}
        <TabsContent value="informations" className="mt-6">
          <ProductInformationsTab productId={productId} article={article} />
        </TabsContent>

        {/* ── Modify tab ────────────────────────────────── */}
        <TabsContent value="modify" className="mt-6">
          <ProductModifyTab
            article={article}
            canUpdate={canUpdateProduct}
            isLoading={hook.isLoading}
            error={hook.error}
            hook={hook}
          />
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
}
