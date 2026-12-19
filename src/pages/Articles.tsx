import { FilterProductsModal } from "@/components/modals/articles/FilterProductsModal";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { StatusBanner } from "@/components/reusables/status-banner";
import { StatCard } from "@/components/dashboard/StatCard";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useArticles } from "@/hooks/articles/useArticles";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";
import { cn } from "@/lib/utils";
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Filter,
  Loader2,
  Package,
  PackageMinus,
  PackageX,
  Percent,
  Plus,
  RefreshCw,
  RotateCcw,
  Ruler,
  Search,
  Tag,
  Trash2,
  UserRoundPen,
  X,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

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

function getStockStatus(currentStock: number, minimumStock: number) {
  if (currentStock <= 0) {
    return {
      label: "Rupture de stock",
      badge: "bg-destructive/10 text-destructive",
      bar: "bg-destructive",
    };
  }
  if (currentStock < minimumStock) {
    return {
      label: "Stock faible",
      badge: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
      bar: "bg-amber-500",
    };
  }
  return {
    label: "Stock disponible",
    badge: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    bar: "bg-emerald-500",
  };
}

export const Products = () => {
  const navigate = useNavigate();
  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canCreateProduct = permissionSet.has(PermissionName.CREATE_PRODUCT);
  const canViewProduct = permissionSet.has(PermissionName.VIEW_PRODUCT);
  const canUpdateProduct = permissionSet.has(PermissionName.UPDATE_PRODUCT);
  const canDeleteProduct = permissionSet.has(PermissionName.DELETE_PRODUCT);

  const {
    articles,
    total,
    page,
    pageSize,
    lastPage,
    stats,
    statsLoading,
    statsError,
    isLoading,
    error,
    isFiltered,
    isExporting,
    stockTypeFilter,
    currentStockFilter,
    minimumStockFilter,
    averagePriceFilter,
    unitFilter,
    unitFilterLabel,
    warehouseFilter,
    warehouseFilterLabel,
    categoryFilter,
    categoryFilterLabel,
    advancedFilterCount,
    searchInput,
    setSearchInput,
    searchQuery,
    handleResetFilters,
    selectedArticle,
    setSelectedArticle,
    deleteError,
    showDeleteModal,
    setShowDeleteModal,
    filterModal,
    setFilterModal,
    handleConfirmDeleteArticle,
    handleOpenDeleteModal,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshArticles,
    handleRetryStats,
    handleExportExcel,
    handleSearchSubmit,
    handleClearSearch,
    handleRemoveFilter,
    handleStockTypeFilterChange,
  } = useArticles();

  const totalPages = Math.ceil(total / pageSize);
  const hasArticles = articles.length > 0;

  // Dashboard stats from the dedicated /products/stats endpoint
  const totalProducts = stats?.totalProducts ?? 0;
  const limitedStockCount = stats?.limitedStockProducts ?? 0;
  const outOfStockCount = stats?.outOfStockProducts ?? 0;

  // Active filter chips (search + advanced filters + stock card filter)
  const activeFilterChips: {
    key: string;
    label: string;
    value: string;
    onRemove: () => void;
  }[] = [];

  // Defensive normalization: the store snapshot may briefly be partial during
  // hot module replacement, so never call string methods on raw values.
  const trimmedSearch = (searchQuery ?? "").trim();
  const trimmedCurrentStock = (currentStockFilter ?? "").trim();
  const trimmedMinimumStock = (minimumStockFilter ?? "").trim();
  const trimmedAveragePrice = (averagePriceFilter ?? "").trim();
  const trimmedUnit = (unitFilter ?? "").trim();
  const trimmedWarehouse = (warehouseFilter ?? "").trim();
  const trimmedCategory = (categoryFilter ?? "").trim();

  if (trimmedSearch) {
    activeFilterChips.push({
      key: "name",
      label: "Nom",
      value: trimmedSearch,
      onRemove: handleClearSearch,
    });
  }
  if (stockTypeFilter === "limited") {
    activeFilterChips.push({
      key: "stockType",
      label: "Statut",
      value: "Stock faible",
      onRemove: () => handleStockTypeFilterChange(""),
    });
  } else if (stockTypeFilter === "out_of_stock") {
    activeFilterChips.push({
      key: "stockType",
      label: "Statut",
      value: "Rupture de stock",
      onRemove: () => handleStockTypeFilterChange(""),
    });
  }
  if (trimmedCurrentStock) {
    activeFilterChips.push({
      key: "stock",
      label: "Stock actuel",
      value: trimmedCurrentStock,
      onRemove: () => handleRemoveFilter("stock"),
    });
  }
  if (trimmedMinimumStock) {
    activeFilterChips.push({
      key: "minimumStock",
      label: "Stock minimum",
      value: trimmedMinimumStock,
      onRemove: () => handleRemoveFilter("minimumStock"),
    });
  }
  if (trimmedAveragePrice) {
    activeFilterChips.push({
      key: "averagePrice",
      label: "Prix moyen",
      value: trimmedAveragePrice,
      onRemove: () => handleRemoveFilter("averagePrice"),
    });
  }
  if (trimmedUnit) {
    activeFilterChips.push({
      key: "unit",
      label: "Unité",
      value: unitFilterLabel || `#${trimmedUnit}`,
      onRemove: () => handleRemoveFilter("unit"),
    });
  }
  if (trimmedWarehouse) {
    activeFilterChips.push({
      key: "warehouse",
      label: "Dépôt",
      value: warehouseFilterLabel || `#${trimmedWarehouse}`,
      onRemove: () => handleRemoveFilter("warehouse"),
    });
  }
  if (trimmedCategory) {
    activeFilterChips.push({
      key: "category",
      label: "Catégorie",
      value: categoryFilterLabel || `#${trimmedCategory}`,
      onRemove: () => handleRemoveFilter("category"),
    });
  }

  const hasActiveSearchOrFilters =
    isFiltered || trimmedSearch !== "" || activeFilterChips.length > 0;

  return (
    <DashboardLayout>
      {/* ── Page header ─────────────────────────────────── */}
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
            <Package className="h-6 w-6" />
          </div>
          <div>
            <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Produits / Catalogue
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Gestion des produits
            </h1>
            <p className="mt-1 max-w-2xl text-muted-foreground">
              Gérez les produits enregistrés, surveillez leur stock et ajustez
              leurs informations.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={handleExportExcel}
            variant="outline"
            disabled={isExporting}
            title="Exporter tous les produits (toutes les pages)"
            className="h-10 gap-2 border-border shadow-sm"
          >
            {isExporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            Exporter Excel
          </Button>
          <Button
            onClick={handleRefreshArticles}
            variant="outline"
            disabled={isLoading}
            className="h-10 gap-2 border-border shadow-sm"
          >
            <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
            Actualiser
          </Button>
          {canCreateProduct && (
            <Button
              onClick={() => navigate("/products/create")}
              className="h-10 gap-2 shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Ajouter un produit
            </Button>
          )}
        </div>
      </div>

      {/* ── Stat Cards ──────────────────────────────────── */}
      <div className="mb-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Produits totaux"
          value={totalProducts.toString()}
          icon={Package}
          delay={0}
          loading={statsLoading}
          active={stockTypeFilter === ""}
          onClick={() => handleStockTypeFilterChange("")}
        />
        <StatCard
          title="Produits à quantité limitée"
          value={limitedStockCount.toString()}
          icon={PackageMinus}
          delay={0}
          loading={statsLoading}
          active={stockTypeFilter === "limited"}
          onClick={() => handleStockTypeFilterChange("limited")}
        />
        <StatCard
          title="Produits épuisés"
          value={outOfStockCount.toString()}
          icon={PackageX}
          delay={0}
          loading={statsLoading}
          active={stockTypeFilter === "out_of_stock"}
          onClick={() => handleStockTypeFilterChange("out_of_stock")}
        />
      </div>

      {/* Stats error banner */}
      {statsError && (
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <StatusBanner
            variant="warning"
            title="Erreur de chargement des statistiques"
            description={statsError}
            className="flex-1"
          />
          <Button
            variant="outline"
            onClick={handleRetryStats}
            disabled={statsLoading}
            className="shrink-0 gap-2"
          >
            <RefreshCw
              className={cn("h-4 w-4", statsLoading && "animate-spin")}
            />
            Réessayer
          </Button>
        </div>
      )}

      {/* ── Search & filter toolbar ─────────────────────── */}
      <div className="mb-6 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative w-full sm:max-w-md sm:flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Rechercher un produit par nom"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleSearchSubmit();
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
                  onClick={handleClearSearch}
                  aria-label="Effacer la recherche"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
            <Button
              variant="outline"
              onClick={handleSearchSubmit}
              disabled={isLoading}
              className="h-10 gap-2 border-border shadow-sm"
            >
              <Search className="h-4 w-4" />
              Rechercher
            </Button>
          </div>

          <Button
            onClick={() => setFilterModal(true)}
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
                — {total} produit{total !== 1 ? "s" : ""} trouvé
                {total !== 1 ? "s" : ""}
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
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

      {/* ── Products Table ──────────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        {isLoading && articles.length > 0 && (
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
                    <Package className="h-4 w-4 text-primary" />
                    <span className="text-xs uppercase tracking-wider">Nom</span>
                  </div>
                </th>
                <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <PackageMinus className="h-4 w-4 text-primary/70" />
                    <span className="text-xs uppercase tracking-wider">
                      Stock
                    </span>
                  </div>
                </th>
                <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Tag className="h-4 w-4 text-primary/70" />
                    <span className="text-xs uppercase tracking-wider">
                      Prix moyen
                    </span>
                  </div>
                </th>
                <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Percent className="h-4 w-4 text-primary/70" />
                    <span className="text-xs uppercase tracking-wider">TVA</span>
                  </div>
                </th>
                <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-primary/70" />
                    <span className="text-xs uppercase tracking-wider">
                      Dépôt
                    </span>
                  </div>
                </th>
                <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Ruler className="h-4 w-4 text-primary/70" />
                    <span className="text-xs uppercase tracking-wider">
                      Unité
                    </span>
                  </div>
                </th>
                <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Tag className="h-4 w-4 text-primary/70" />
                    <span className="text-xs uppercase tracking-wider">
                      Catégorie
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
              {isLoading && articles.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">
                        Chargement des produits...
                      </p>
                    </div>
                  </td>
                </tr>
              ) : !hasArticles ? (
                <tr>
                  <td colSpan={8} className="px-6 py-14 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                        <Package className="h-6 w-6" />
                      </div>
                      <p className="text-sm font-medium text-foreground">
                        Aucun produit trouvé
                      </p>
                      <p className="max-w-sm text-xs text-muted-foreground">
                        {hasActiveSearchOrFilters
                          ? "Aucun produit ne correspond à votre recherche ou à vos filtres actuels."
                          : "Votre catalogue est vide. Ajoutez un produit pour commencer à gérer votre stock."}
                      </p>
                      {hasActiveSearchOrFilters ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleResetFilters}
                          className="mt-2 gap-2"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Réinitialiser les filtres
                        </Button>
                      ) : canCreateProduct ? (
                        <Button
                          size="sm"
                          onClick={() => navigate("/products/create")}
                          className="mt-2 gap-2"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Ajouter un produit
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ) : (
                articles.map((article) => {
                  const status = getStockStatus(
                    article.currentStock,
                    article.minimumStock,
                  );
                  const unitSuffix = article.unitName
                    ? ` ${article.unitName}`
                    : "";
                  const warehouseNames = article.warehouses
                    .map((warehouse) => warehouse.warehouseName)
                    .filter(Boolean);
                  const visibleWarehouses = warehouseNames.slice(0, 2);
                  const extraWarehouses =
                    warehouseNames.length - visibleWarehouses.length;
                  const denominator =
                    article.minimumStock > 0
                      ? article.minimumStock * 2
                      : Math.max(article.currentStock, 1);
                  const stockFill = Math.min(
                    100,
                    Math.max(0, (article.currentStock / denominator) * 100),
                  );

                  return (
                    <tr
                      key={article.id}
                      className="border-b border-border/50 transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted"
                    >
                      <td className="px-6 py-4 align-middle">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/20">
                            <Package className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <Link
                              to={`/product/${article.id}`}
                              className="block truncate font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
                            >
                              {article.name}
                            </Link>
                            <p className="text-xs text-muted-foreground">
                              #{article.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4 align-middle">
                        <div className="min-w-[130px] space-y-1.5">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span
                              className={cn(
                                "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
                                status.badge,
                              )}
                            >
                              {formatQuantity(article.currentStock)}
                              {unitSuffix}
                            </span>
                            <span className="text-[11px] text-muted-foreground">
                              min {formatQuantity(article.minimumStock)}
                            </span>
                          </div>
                          <div
                            className="h-1.5 w-full max-w-[140px] overflow-hidden rounded-full bg-muted"
                            title={status.label}
                          >
                            <div
                              className={cn(
                                "h-full rounded-full transition-all",
                                status.bar,
                              )}
                              style={{ width: `${stockFill}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4 align-middle whitespace-nowrap">
                        <span className="text-foreground/80">
                          {formatPrice(article.averagePrice)}
                        </span>
                      </td>

                      <td className="px-6 py-4 align-middle whitespace-nowrap">
                        {article.tvaAmount != null ? (
                          <span className="inline-flex items-center rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-xs font-medium text-foreground/80">
                            {formatQuantity(article.tvaAmount)} %
                          </span>
                        ) : (
                          <span className="text-sm text-muted-foreground">—</span>
                        )}
                      </td>

                      <td className="px-6 py-4 align-middle">
                        {visibleWarehouses.length > 0 ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {visibleWarehouses.map((name, index) => (
                              <span
                                key={`${name}-${index}`}
                                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-xs font-medium text-foreground/80"
                              >
                                <Building2 className="h-3 w-3 text-muted-foreground" />
                                {name}
                              </span>
                            ))}
                            {extraWarehouses > 0 && (
                              <span
                                title={warehouseNames.join(", ")}
                                className="inline-flex items-center rounded-full border border-border bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground"
                              >
                                +{extraWarehouses}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                            Non défini
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-4 align-middle">
                        {article.unitName ? (
                          <div className="flex items-center gap-2 text-foreground/80">
                            <Ruler className="h-3.5 w-3.5 text-muted-foreground" />
                            {article.unitName}
                          </div>
                        ) : (
                          <span className="inline-flex items-center rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                            Non défini
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-4 align-middle">
                        {article.categoryName ? (
                          <div className="flex items-center gap-2 text-foreground/80">
                            <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                            {article.categoryName}
                          </div>
                        ) : (
                          <span className="inline-flex items-center rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                            Non défini
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-4 text-right align-middle">
                        <div className="flex items-center justify-end gap-1">
                          {canViewProduct && (
                            <Link
                              to={`/product/${article.id}`}
                              title="Voir les détails"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                            >
                              <Eye className="h-4 w-4" />
                              <span className="sr-only">Voir détails</span>
                            </Link>
                          )}

                          {canUpdateProduct && (
                            <Link
                              to={`/product/${article.id}?tab=modify`}
                              title="Modifier le produit"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                            >
                              <UserRoundPen className="h-4 w-4" />
                              <span className="sr-only">Modifier</span>
                            </Link>
                          )}

                          {canDeleteProduct && (
                            <Button
                              onClick={() => {
                                handleOpenDeleteModal(article);
                              }}
                              variant="ghost"
                              size="sm"
                              title="Supprimer le produit"
                              className="h-8 w-8 p-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            >
                              <span className="sr-only">Supprimer</span>
                              <Trash2 className="h-4 w-4" />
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
      {hasArticles && (
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Page {page} sur {totalPages || 1} — {total} produit
            {total !== 1 ? "s" : ""} au total
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || isLoading}
              onClick={handleLoadPreviousPage}
              className="gap-1"
            >
              <ChevronLeft className="h-4 w-4" />
              Précédent
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={lastPage || isLoading}
              onClick={handleLoadNextPage}
              className="gap-1"
            >
              Suivant
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Filter Product Modal */}
      <FilterProductsModal
        open={filterModal}
        onOpenChange={() => setFilterModal(false)}
      />

      {/* Confirm Delete Modal */}
      <ConfirmDeleteModal
        title="Supprimer le produit"
        description="Voulez-vous vraiment supprimer ce produit ? Cette action est irréversible."
        error={deleteError}
        onOpenChange={(open) => {
          setShowDeleteModal(open);
          if (!open) setSelectedArticle(undefined);
        }}
        onConfirm={handleConfirmDeleteArticle}
        open={showDeleteModal}
      />
    </DashboardLayout>
  );
};
