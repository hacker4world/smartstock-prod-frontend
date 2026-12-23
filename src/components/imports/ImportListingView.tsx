import { ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { StatusBanner } from "@/components/reusables/status-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  ImportAdvancedFilterKey,
  ImportFilterLabels,
  ImportFilters,
  ImportResponse,
  getImportItemTotalStock,
} from "@/models/import-export.dtos";
import {
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Factory,
  Filter,
  Loader2,
  MessageSquare,
  Package,
  PackageCheck,
  PackagePlus,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  User,
  X,
} from "lucide-react";

// ─────────────────────────────────────────────────────────────────────────────
// Formatting helpers
// ─────────────────────────────────────────────────────────────────────────────

function formatQuantity(value: number): string {
  const safe = Number(value ?? 0);
  if (!Number.isFinite(safe)) return "0";
  return safe.toLocaleString("fr-FR", { maximumFractionDigits: 2 });
}

function formatPrice(value: number): string {
  const safe = Number(value ?? 0);
  if (!Number.isFinite(safe)) return "0,00 DT";
  return `${safe.toLocaleString("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} DT`;
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const parsed = parseISO(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return format(parsed, "dd MMMM yyyy", { locale: fr });
}

function formatFilterDate(value: string): string {
  const parsed = parseISO(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return format(parsed, "dd MMMM yyyy", { locale: fr });
}

function getImportTotalQuantity(imp: ImportResponse): number {
  return (imp.importItems ?? []).reduce(
    (sum, item) => sum + getImportItemTotalStock(item),
    0,
  );
}

function getImportTotalAmount(imp: ImportResponse): number {
  return (imp.importItems ?? []).reduce(
    (sum, item) =>
      sum + getImportItemTotalStock(item) * Number(item.unitPrice ?? 0),
    0,
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Props
// ─────────────────────────────────────────────────────────────────────────────

export interface ImportListingViewProps {
  mode: "pending" | "confirmed";
  imports: ImportResponse[];
  total: number;
  page: number;
  pageSize: number;
  lastPage: boolean;
  isLoading: boolean;
  error: string | null;
  isFiltered: boolean;

  // Search
  searchInput: string;
  searchQuery: string;
  onSearchInputChange: (value: string) => void;
  onSearchSubmit: () => void;
  onClearSearch: () => void;
  onResetFilters: () => void;

  // Advanced filters
  filters: ImportFilters | null;
  filterLabels: ImportFilterLabels;
  advancedFilterCount: number;
  onRemoveFilter: (key: ImportAdvancedFilterKey) => void;
  onOpenFilterModal: () => void;

  // Actions
  onRefresh: () => void;
  onLoadNextPage: () => void;
  onLoadPreviousPage: () => void;
  onOpenDeleteModal: (imp: ImportResponse) => void;
  onExport?: () => void;
  isExporting?: boolean;
  deletingId: number | null;
  permissions: {
    canView: boolean;
    canDelete: boolean;
    canCreate?: boolean;
  };

  /** Modals rendered by the page (filter modal, delete confirmation, ...) */
  children?: ReactNode;
}

// ─────────────────────────────────────────────────────────────────────────────
// Main view
// ─────────────────────────────────────────────────────────────────────────────

export function ImportListingView({
  mode,
  imports,
  total,
  page,
  pageSize,
  lastPage,
  isLoading,
  error,
  isFiltered,
  searchInput,
  searchQuery,
  onSearchInputChange,
  onSearchSubmit,
  onClearSearch,
  onResetFilters,
  filters,
  filterLabels,
  advancedFilterCount,
  onRemoveFilter,
  onOpenFilterModal,
  onRefresh,
  onLoadNextPage,
  onLoadPreviousPage,
  onOpenDeleteModal,
  onExport,
  isExporting = false,
  deletingId,
  permissions,
  children,
}: ImportListingViewProps) {
  const navigate = useNavigate();
  const isPending = mode === "pending";
  const StatusIcon = isPending ? PackagePlus : PackageCheck;

  const totalPages = pageSize > 0 ? Math.ceil(total / pageSize) : 1;
  const hasImports = imports.length > 0;

  const breadcrumb = isPending ? "Entrées / En attente" : "Entrées / Confirmées";
  const title = isPending
    ? "Gestion des entrées en attente"
    : "Gestion des entrées confirmées";
  const description = isPending
    ? "Gérez les entrées en attente enregistrées, suivez les quantités reçues par dépôt et confirmez-les."
    : "Consultez les entrées confirmées, suivez les quantités entrées et exportez vos données.";

  // Active filter chips (search + advanced filters)
  const activeFilterChips: {
    key: string;
    label: string;
    value: string;
    onRemove: () => void;
  }[] = [];

  const trimmedSearch = (searchQuery ?? "").trim();

  if (trimmedSearch) {
    activeFilterChips.push({
      key: "observation",
      label: "Observation",
      value: trimmedSearch,
      onRemove: onClearSearch,
    });
  }

  const labels = filterLabels ?? {};

  if (filters) {
    if (filters.supplierId !== undefined) {
      activeFilterChips.push({
        key: "supplierId",
        label: "Fournisseur",
        value: labels.supplierId || `#${filters.supplierId}`,
        onRemove: () => onRemoveFilter("supplierId"),
      });
    }
    if (filters.manufacturerId !== undefined) {
      activeFilterChips.push({
        key: "manufacturerId",
        label: "Fabricant",
        value: labels.manufacturerId || `#${filters.manufacturerId}`,
        onRemove: () => onRemoveFilter("manufacturerId"),
      });
    }
    if (filters.dateFrom !== undefined) {
      activeFilterChips.push({
        key: "dateFrom",
        label: "Date début",
        value: formatFilterDate(filters.dateFrom),
        onRemove: () => onRemoveFilter("dateFrom"),
      });
    }
    if (filters.dateTo !== undefined) {
      activeFilterChips.push({
        key: "dateTo",
        label: "Date fin",
        value: formatFilterDate(filters.dateTo),
        onRemove: () => onRemoveFilter("dateTo"),
      });
    }
    if (filters.productId !== undefined) {
      activeFilterChips.push({
        key: "productId",
        label: "Produit",
        value: labels.productId || `#${filters.productId}`,
        onRemove: () => onRemoveFilter("productId"),
      });
    }
    if (filters.warehouseId !== undefined) {
      activeFilterChips.push({
        key: "warehouseId",
        label: "Dépôt",
        value: labels.warehouseId || `#${filters.warehouseId}`,
        onRemove: () => onRemoveFilter("warehouseId"),
      });
    }
    if (filters.unitPriceFrom !== undefined) {
      activeFilterChips.push({
        key: "unitPriceFrom",
        label: "Prix min",
        value: labels.unitPriceFrom || formatPrice(filters.unitPriceFrom),
        onRemove: () => onRemoveFilter("unitPriceFrom"),
      });
    }
    if (filters.unitPriceTo !== undefined) {
      activeFilterChips.push({
        key: "unitPriceTo",
        label: "Prix max",
        value: labels.unitPriceTo || formatPrice(filters.unitPriceTo),
        onRemove: () => onRemoveFilter("unitPriceTo"),
      });
    }
    if (filters.enteredStockFrom !== undefined) {
      activeFilterChips.push({
        key: "enteredStockFrom",
        label: "Stock min",
        value:
          labels.enteredStockFrom || formatQuantity(filters.enteredStockFrom),
        onRemove: () => onRemoveFilter("enteredStockFrom"),
      });
    }
    if (filters.enteredStockTo !== undefined) {
      activeFilterChips.push({
        key: "enteredStockTo",
        label: "Stock max",
        value: labels.enteredStockTo || formatQuantity(filters.enteredStockTo),
        onRemove: () => onRemoveFilter("enteredStockTo"),
      });
    }
    if (filters.accountId !== undefined) {
      activeFilterChips.push({
        key: "accountId",
        label: "Compte",
        value: labels.accountId || `#${filters.accountId}`,
        onRemove: () => onRemoveFilter("accountId"),
      });
    }
  }

  const hasActiveSearchOrFilters =
    isFiltered || trimmedSearch !== "" || activeFilterChips.length > 0;

  return (
    <DashboardLayout>
      {/* ── Page header ─────────────────────────────────── */}
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
            <StatusIcon className="h-6 w-6" />
          </div>
          <div>
            <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {breadcrumb}
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              {title}
            </h1>
            <p className="mt-1 max-w-2xl text-muted-foreground">{description}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onExport && (
            <Button
              onClick={onExport}
              variant="outline"
              disabled={isExporting}
              title={
                isPending
                  ? "Exporter toutes les entrées en attente (toutes les pages)"
                  : "Exporter toutes les entrées confirmées (toutes les pages)"
              }
              className="h-10 gap-2 border-border shadow-sm"
            >
              {isExporting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              Exporter Excel
            </Button>
          )}
          <Button
            onClick={onRefresh}
            variant="outline"
            disabled={isLoading}
            className="h-10 gap-2 border-border shadow-sm"
          >
            <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
            Actualiser
          </Button>
          {isPending && permissions.canCreate && (
            <Button
              onClick={() => navigate("/imports/pending/create")}
              className="h-10 gap-2 shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Ajouter une entrée
            </Button>
          )}
        </div>
      </div>

      {/* ── Search & filter toolbar ─────────────────────── */}
      <div className="mb-6 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative w-full sm:max-w-md sm:flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Rechercher une entrée par observation"
                value={searchInput}
                onChange={(e) => onSearchInputChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    onSearchSubmit();
                  }
                }}
                disabled={isLoading}
                className="h-10 border-input bg-background pl-9 pr-9 shadow-sm focus-visible:ring-1"
              />
              {isLoading ? (
                <Loader2 className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
              ) : searchInput ? (
                <button
                  type="button"
                  onClick={onClearSearch}
                  aria-label="Effacer la recherche"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
            <Button
              variant="outline"
              onClick={onSearchSubmit}
              disabled={isLoading}
              className="h-10 gap-2 border-border shadow-sm"
            >
              <Search className="h-4 w-4" />
              Rechercher
            </Button>
          </div>

          <Button
            onClick={onOpenFilterModal}
            variant="outline"
            disabled={isLoading}
            className="h-10 gap-2 border-border shadow-sm"
          >
            <Filter className="h-4 w-4" />
            Filtres avancés
            {advancedFilterCount > 0 && (
              <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground">
                {advancedFilterCount}
              </span>
            )}
          </Button>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="mb-6">
          <StatusBanner
            variant="danger"
            title="Erreur"
            description={error}
            className="relative mb-4"
          />
        </div>
      )}

      {/* Filtered List Indicator + Active filter chips */}
      {hasActiveSearchOrFilters && (
        <div className="mb-6 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-sm text-primary">
              <Filter className="h-4 w-4" />
              <span className="font-medium">Liste filtrée</span>
              <span className="text-foreground/70">
                — {total} entrée{total !== 1 ? "s" : ""} trouvée
                {total !== 1 ? "s" : ""}
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onResetFilters}
              className="h-8 gap-1.5 self-start text-xs text-primary hover:bg-primary/10 sm:self-auto"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Réinitialiser
            </Button>
          </div>

          {activeFilterChips.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {activeFilterChips.map((chip) => (
                <span
                  key={chip.key}
                  className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-background py-1 pl-2.5 pr-1 text-xs font-medium text-foreground shadow-sm"
                >
                  <span className="text-muted-foreground">{chip.label} :</span>
                  {chip.value}
                  <button
                    type="button"
                    onClick={chip.onRemove}
                    aria-label={`Retirer le filtre ${chip.label}`}
                    className="rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Imports Table ───────────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        {isLoading && imports.length > 0 && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/60 backdrop-blur-[1px]">
            <div className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-medium text-muted-foreground shadow-sm">
              <Loader2 className="h-4 w-4 animate-spin" />
              Mise à jour...
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full caption-bottom text-sm">
            <thead className="[&_tr]:border-b">
              <tr className="border-b border-border/50 bg-muted/30 transition-colors hover:bg-muted/40">
                <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <StatusIcon className="h-4 w-4 text-primary" />
                    <span className="text-xs uppercase tracking-wider">
                      Entrée
                    </span>
                  </div>
                </th>
                <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-primary/70" />
                    <span className="text-xs uppercase tracking-wider">
                      Date
                    </span>
                  </div>
                </th>
                <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-primary/70" />
                    <span className="text-xs uppercase tracking-wider">
                      Fournisseur
                    </span>
                  </div>
                </th>
                <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Factory className="h-4 w-4 text-primary/70" />
                    <span className="text-xs uppercase tracking-wider">
                      Fabricant
                    </span>
                  </div>
                </th>
                <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4 text-primary/70" />
                    <span className="text-xs uppercase tracking-wider">
                      Produits
                    </span>
                  </div>
                </th>
                <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-primary/70" />
                    <span className="text-xs uppercase tracking-wider">
                      Observation
                    </span>
                  </div>
                </th>
                <th className="h-12 px-6 text-right align-middle font-medium text-muted-foreground">
                  <span className="text-xs uppercase tracking-wider">
                    Actions
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="[&_tr:last-child]:border-0">
              {isLoading && imports.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">
                        Chargement des entrées{" "}
                        {isPending ? "en attente" : "confirmées"}...
                      </p>
                    </div>
                  </td>
                </tr>
              ) : !hasImports ? (
                <tr>
                  <td colSpan={7} className="px-6 py-14 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                        <StatusIcon className="h-6 w-6" />
                      </div>
                      <p className="text-sm font-medium text-foreground">
                        Aucune entrée {isPending ? "en attente" : "confirmée"}{" "}
                        trouvée
                      </p>
                      <p className="max-w-sm text-xs text-muted-foreground">
                        {hasActiveSearchOrFilters
                          ? "Aucune entrée ne correspond à votre recherche ou à vos filtres actuels."
                          : isPending
                            ? "Aucune entrée en attente pour le moment. Créez une entrée pour commencer."
                            : "Aucune entrée confirmée pour le moment."}
                      </p>
                      {hasActiveSearchOrFilters ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={onResetFilters}
                          className="mt-2 gap-2"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Réinitialiser les filtres
                        </Button>
                      ) : isPending && permissions.canCreate ? (
                        <Button
                          size="sm"
                          onClick={() => navigate("/imports/pending/create")}
                          className="mt-2 gap-2"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Ajouter une entrée
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ) : (
                imports.map((imp) => {
                  const accountName = imp.account
                    ? `${imp.account.firstname} ${imp.account.lastname}`
                    : "—";
                  const supplierName = imp.supplier?.name?.trim();
                  const manufacturerName = imp.manufacturer?.name?.trim();
                  const productsCount = imp.importItems?.length ?? 0;
                  const totalQuantity = getImportTotalQuantity(imp);
                  const totalAmount = getImportTotalAmount(imp);
                  const detailsPath = `/imports/${mode}/${imp.id}`;

                  return (
                    <tr
                      key={imp.id}
                      className="border-b border-border/50 transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted"
                    >
                      <td className="px-6 py-4 align-middle">
                        <div className="flex items-center gap-3">
                          <div
                            className={cn(
                              "flex h-9 w-9 shrink-0 items-center justify-center rounded-full ring-1",
                              isPending
                                ? "bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-400"
                                : "bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:text-emerald-400",
                            )}
                          >
                            <StatusIcon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            {permissions.canView ? (
                              <Link
                                to={detailsPath}
                                className="block truncate font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
                              >
                                Entrée #{imp.id}
                              </Link>
                            ) : (
                              <span className="block truncate font-medium text-foreground">
                                Entrée #{imp.id}
                              </span>
                            )}
                            <p className="flex items-center gap-1 text-xs text-muted-foreground">
                              <User className="h-3 w-3 shrink-0" />
                              <span className="truncate">{accountName}</span>
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4 align-middle">
                        <div className="flex flex-col gap-1.5">
                          <span className="flex items-center gap-1.5 whitespace-nowrap text-foreground/80">
                            <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />
                            {formatDate(imp.date)}
                          </span>
                          <span
                            className={cn(
                              "inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                              isPending
                                ? "bg-amber-500/10 text-amber-700 dark:text-amber-400"
                                : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
                            )}
                          >
                            {isPending ? "En attente" : "Confirmée"}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4 align-middle">
                        {supplierName ? (
                          <div className="flex items-center gap-2 text-foreground/80">
                            <Building2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                            <span
                              className="max-w-[180px] truncate"
                              title={supplierName}
                            >
                              {supplierName}
                            </span>
                          </div>
                        ) : (
                          <span className="inline-flex items-center rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                            Non défini
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-4 align-middle">
                        {manufacturerName ? (
                          <div className="flex items-center gap-2 text-foreground/80">
                            <Factory className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                            <span
                              className="max-w-[180px] truncate"
                              title={manufacturerName}
                            >
                              {manufacturerName}
                            </span>
                          </div>
                        ) : (
                          <span className="inline-flex items-center rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                            Non défini
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-4 align-middle">
                        <div className="min-w-[150px] space-y-1.5">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-xs font-medium text-foreground/80">
                            <Package className="h-3 w-3 text-muted-foreground" />
                            {productsCount} produit
                            {productsCount !== 1 ? "s" : ""}
                          </span>
                          {totalQuantity > 0 ? (
                            <p className="text-[11px] text-muted-foreground">
                              {formatQuantity(totalQuantity)} unité
                              {totalQuantity > 1 ? "s" : ""} ·{" "}
                              {formatPrice(totalAmount)}
                            </p>
                          ) : (
                            <p className="text-[11px] text-muted-foreground">
                              Aucune quantité
                            </p>
                          )}
                        </div>
                      </td>

                      <td className="px-6 py-4 align-middle">
                        {imp.observation?.trim() ? (
                          <span
                            className="block max-w-[220px] truncate text-foreground/80"
                            title={imp.observation}
                          >
                            {imp.observation}
                          </span>
                        ) : (
                          <span className="text-sm text-muted-foreground">
                            —
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-4 text-right align-middle">
                        <div className="flex items-center justify-end gap-1">
                          {permissions.canView && (
                            <Link
                              to={detailsPath}
                              title="Voir les détails"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                            >
                              <Eye className="h-4 w-4" />
                              <span className="sr-only">Voir détails</span>
                            </Link>
                          )}
                          {permissions.canDelete && (
                            <Button
                              onClick={() => onOpenDeleteModal(imp)}
                              variant="ghost"
                              size="sm"
                              disabled={deletingId === imp.id || isLoading}
                              title="Supprimer l'entrée"
                              className="h-8 w-8 p-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            >
                              <span className="sr-only">Supprimer</span>
                              {deletingId === imp.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Trash2 className="h-4 w-4" />
                              )}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Pagination Controls ─────────────────────────── */}
      {hasImports && (
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Page {page} sur {totalPages || 1} — {total} entrée
            {total !== 1 ? "s" : ""} au total
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || isLoading}
              onClick={onLoadPreviousPage}
              className="gap-1"
            >
              <ChevronLeft className="h-4 w-4" />
              Précédent
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={lastPage || isLoading}
              onClick={onLoadNextPage}
              className="gap-1"
            >
              Suivant
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {children}
    </DashboardLayout>
  );
}
