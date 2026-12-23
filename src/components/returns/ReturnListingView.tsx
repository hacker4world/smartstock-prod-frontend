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
  ReturnAdvancedFilterKey,
  ReturnEntity,
  ReturnFilterLabels,
  ReturnFilters,
} from "@/models/return.model";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Filter,
  HardHat,
  Loader2,
  MessageSquare,
  Package,
  PackageCheck,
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

function getReturnTotalQuantity(ret: ReturnEntity): number {
  return (ret.returnItems ?? []).reduce(
    (sum, item) => sum + Number(item.returnedStock ?? 0),
    0,
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Props
// ─────────────────────────────────────────────────────────────────────────────

export interface ReturnListingViewProps {
  mode: "pending" | "confirmed";
  returns: ReturnEntity[];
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
  filters: ReturnFilters | null;
  filterLabels: ReturnFilterLabels;
  advancedFilterCount: number;
  onRemoveFilter: (key: ReturnAdvancedFilterKey) => void;
  onOpenFilterModal: () => void;

  // Actions
  onRefresh: () => void;
  onLoadNextPage: () => void;
  onLoadPreviousPage: () => void;
  onOpenDeleteModal: (ret: ReturnEntity) => void;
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

export function ReturnListingView({
  mode,
  returns,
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
}: ReturnListingViewProps) {
  const navigate = useNavigate();
  const isPending = mode === "pending";
  const StatusIcon = isPending ? RotateCcw : PackageCheck;

  const totalPages = pageSize > 0 ? Math.ceil(total / pageSize) : 1;
  const hasReturns = returns.length > 0;

  const basePath = "/article-returns";
  const listSegment = isPending ? "pending-returns" : "confirmed-returns";

  const breadcrumb = isPending ? "Retours / En attente" : "Retours / Confirmés";
  const title = isPending
    ? "Gestion des retours en attente"
    : "Gestion des retours confirmés";
  const description = isPending
    ? "Gérez les retours d'articles en attente, suivez les quantités retournées par chantier et confirmez-les."
    : "Consultez les retours confirmés, suivez les quantités retournées et exportez vos données.";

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
    if (filters.constructionSiteId !== undefined) {
      activeFilterChips.push({
        key: "constructionSiteId",
        label: "Chantier",
        value: labels.constructionSiteId || `#${filters.constructionSiteId}`,
        onRemove: () => onRemoveFilter("constructionSiteId"),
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
    if (filters.accountId !== undefined) {
      activeFilterChips.push({
        key: "accountId",
        label: "Demandeur",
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
                  ? "Exporter tous les retours en attente (toutes les pages)"
                  : "Exporter tous les retours confirmés (toutes les pages)"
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
              onClick={() => navigate(`${basePath}/${listSegment}/create`)}
              className="h-10 gap-2 shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Ajouter un retour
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
                placeholder="Rechercher un retour par observation"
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
                — {total} retour{total !== 1 ? "s" : ""} trouvé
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

      {/* ── Returns Table ───────────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        {isLoading && returns.length > 0 && (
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
                      Retour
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
                    <HardHat className="h-4 w-4 text-primary/70" />
                    <span className="text-xs uppercase tracking-wider">
                      Chantier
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
              {isLoading && returns.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">
                        Chargement des retours{" "}
                        {isPending ? "en attente" : "confirmés"}...
                      </p>
                    </div>
                  </td>
                </tr>
              ) : !hasReturns ? (
                <tr>
                  <td colSpan={6} className="px-6 py-14 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                        <StatusIcon className="h-6 w-6" />
                      </div>
                      <p className="text-sm font-medium text-foreground">
                        Aucun retour {isPending ? "en attente" : "confirmé"}{" "}
                        trouvé
                      </p>
                      <p className="max-w-sm text-xs text-muted-foreground">
                        {hasActiveSearchOrFilters
                          ? "Aucun retour ne correspond à votre recherche ou à vos filtres actuels."
                          : isPending
                            ? "Aucun retour en attente pour le moment. Créez un retour pour commencer."
                            : "Aucun retour confirmé pour le moment."}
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
                          onClick={() =>
                            navigate(`${basePath}/${listSegment}/create`)
                          }
                          className="mt-2 gap-2"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Ajouter un retour
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ) : (
                returns.map((ret) => {
                  const siteName =
                    ret.constructionSite?.name?.trim() ||
                    ret.constructionSiteName?.trim();
                  const accountName = ret.account
                    ? `${ret.account.firstname} ${ret.account.lastname}`.trim()
                    : "—";
                  const productsCount = ret.returnItems?.length ?? 0;
                  const totalQuantity = getReturnTotalQuantity(ret);
                  const detailsPath = `${basePath}/${listSegment}/${ret.id}`;

                  return (
                    <tr
                      key={ret.id}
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
                                Retour #{ret.id}
                              </Link>
                            ) : (
                              <span className="block truncate font-medium text-foreground">
                                Retour #{ret.id}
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
                            {formatDate(ret.date)}
                          </span>
                          <span
                            className={cn(
                              "inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                              isPending
                                ? "bg-amber-500/10 text-amber-700 dark:text-amber-400"
                                : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
                            )}
                          >
                            {isPending ? "En attente" : "Confirmé"}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4 align-middle">
                        {siteName ? (
                          <div className="flex items-center gap-2 text-foreground/80">
                            <HardHat className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                            <span
                              className="max-w-[200px] truncate"
                              title={siteName}
                            >
                              {siteName}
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
                              {totalQuantity > 1 ? "s" : ""} retournée
                              {totalQuantity > 1 ? "s" : ""}
                            </p>
                          ) : (
                            <p className="text-[11px] text-muted-foreground">
                              Aucune quantité
                            </p>
                          )}
                        </div>
                      </td>

                      <td className="px-6 py-4 align-middle">
                        {ret.observation?.trim() ? (
                          <span
                            className="block max-w-[220px] truncate text-foreground/80"
                            title={ret.observation}
                          >
                            {ret.observation}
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
                              onClick={() => onOpenDeleteModal(ret)}
                              variant="ghost"
                              size="sm"
                              disabled={deletingId === ret.id || isLoading}
                              title="Supprimer le retour"
                              className="h-8 w-8 p-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            >
                              <span className="sr-only">Supprimer</span>
                              {deletingId === ret.id ? (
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
      {hasReturns && (
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Page {page} sur {totalPages || 1} — {total} retour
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
