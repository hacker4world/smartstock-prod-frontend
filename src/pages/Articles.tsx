import { CreateProductModal } from "@/components/modals/articles/CreateProductModal";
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
  Plus,
  RefreshCw,
  Ruler,
  Search,
  Tag,
  Trash2,
} from "lucide-react";
import { Link } from "react-router-dom";

export const Products = () => {
  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canCreateProduct = permissionSet.has(PermissionName.CREATE_PRODUCT);
  const canViewProduct = permissionSet.has(PermissionName.VIEW_PRODUCT);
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
    searchInput,
    setSearchInput,
    handleResetFilters,
    selectedArticle,
    setSelectedArticle,
    deleteError,
    showCreateModal,
    setShowCreateModal,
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
    handleClearError,
    handleSearchSubmit,
    handleStockTypeFilterChange,
  } = useArticles();

  const totalPages = Math.ceil(total / pageSize);
  const hasArticles = articles.length > 0;

  // Dashboard stats from the dedicated /products/stats endpoint
  const totalProducts = stats?.totalProducts ?? 0;
  const limitedStockCount = stats?.limitedStockProducts ?? 0;
  const outOfStockCount = stats?.outOfStockProducts ?? 0;

  return (
    <DashboardLayout>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Management des produits
          </h1>
          <p className="text-muted-foreground mt-1">
            Gérez les produits enregistrés
          </p>
        </div>
        <Button
          onClick={handleExportExcel}
          variant="outline"
          disabled={isExporting}
          className="gap-2 border-border h-10 shadow-sm shrink-0"
        >
          {isExporting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          Exporter Excel
        </Button>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 mb-8">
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
            className="gap-2 shrink-0"
          >
            <RefreshCw
              className={`h-4 w-4 ${statsLoading ? "animate-spin" : ""}`}
            />
            Réessayer
          </Button>
        </div>
      )}

      {/* Search & Actions Bar */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher produits par nom"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleSearchSubmit();
              }
            }}
            disabled={isLoading}
            className="pl-10 h-10 bg-background border-input shadow-sm focus-visible:ring-1"
          />
          {isLoading && (
            <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
          )}
        </div>
        <div className="flex gap-2">
          <Button
            onClick={handleRefreshArticles}
            variant="outline"
            disabled={isLoading}
            className="gap-2 border-border h-10 shadow-sm"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            Actualiser
          </Button>
          <Button
            onClick={() => setFilterModal(true)}
            variant="outline"
            disabled={isLoading}
            className="gap-2 border-border h-10 shadow-sm"
          >
            <Filter className="h-4 w-4" />
            Filtres avancés
          </Button>
          {canCreateProduct && (
            <Button
              onClick={() => setShowCreateModal(true)}
              className="gap-2 h-10 shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Ajouter un produit
            </Button>
          )}
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="mb-6">
          <StatusBanner
            variant="danger"
            title="Erreur"
            description={error}
            className="mb-4 relative"
          />
        </div>
      )}

      {/* Filtered List Indicator */}
      {isFiltered && (
        <div className="mb-4 flex items-center justify-between rounded-lg border border-primary/20 bg-primary/5 px-4 py-3">
          <p className="text-sm text-primary">
            Liste filtrée — {total} produit{total !== 1 ? "s" : ""} trouvé
            {total !== 1 ? "s" : ""}
          </p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              handleResetFilters();
            }}
            className="h-8 text-xs"
          >
            Réinitialiser
          </Button>
        </div>
      )}

      {/* Products Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <table className="w-full caption-bottom text-sm">
          <thead className="[&_tr]:border-b">
            <tr className="border-b border-border/50 bg-muted/30 transition-colors hover:bg-muted/40">
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-primary" />
                  <span className="uppercase text-xs tracking-wider">Nom</span>
                </div>
              </th>
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <PackageMinus className="h-4 w-4 text-primary/70" />
                  <span className="uppercase text-xs tracking-wider">
                    Stock
                  </span>
                </div>
              </th>
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Tag className="h-4 w-4 text-primary/70" />
                  <span className="uppercase text-xs tracking-wider">
                    Prix moyen
                  </span>
                </div>
              </th>
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-primary/70" />
                  <span className="uppercase text-xs tracking-wider">
                    Dépôt
                  </span>
                </div>
              </th>
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Ruler className="h-4 w-4 text-primary/70" />
                  <span className="uppercase text-xs tracking-wider">
                    Unité
                  </span>
                </div>
              </th>
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Tag className="h-4 w-4 text-primary/70" />
                  <span className="uppercase text-xs tracking-wider">
                    Catégorie
                  </span>
                </div>
              </th>
              <th className="h-12 px-6 text-right align-middle font-medium text-muted-foreground">
                <span className="uppercase text-xs tracking-wider">
                  Actions
                </span>
              </th>
            </tr>
          </thead>
          <tbody className="[&_tr:last-child]:border-0">
            {isLoading && articles.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center">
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
                <td colSpan={7} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <Package className="h-8 w-8 text-muted-foreground/40" />
                    <p className="text-sm text-muted-foreground">
                      Aucun produit trouvé
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              articles.map((article) => (
                <tr
                  key={article.id}
                  className="border-b border-border/50 transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted"
                >
                  <td className="px-6 py-4 align-middle">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold text-sm ring-1 ring-primary/20">
                        <Package className="h-4 w-4" />
                      </div>
                      <span className="font-medium text-foreground">
                        {article.name}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 align-middle">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          article.currentStock === 0
                            ? "bg-destructive/10 text-destructive"
                            : article.currentStock <= 10
                              ? "bg-amber-500/10 text-amber-600"
                              : "bg-emerald-500/10 text-emerald-600"
                        }`}
                      >
                        {Math.trunc(article.currentStock)}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 align-middle">
                    <span className="text-foreground/80">
                      {article.averagePrice.toLocaleString("fr-FR", {
                        style: "currency",
                        currency: "TND",
                      })}
                    </span>
                  </td>
                  <td className="px-6 py-4 align-middle">
                    {article.warehouseName ? (
                      <div className="flex items-center gap-2 text-foreground/80">
                        <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                        {article.warehouseName}
                      </div>
                    ) : (
                      <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-muted text-muted-foreground border border-border">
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
                      <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-muted text-muted-foreground border border-border">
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
                      <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-muted text-muted-foreground border border-border">
                        Non défini
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right align-middle">
                    <div className="flex items-center justify-end gap-2">
                      {/* View Button */}
                      {canViewProduct && (
                        <Link to={`/product/${article.id}`}>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10"
                          >
                            <span className="sr-only">Voir détails</span>
                            <Eye className="h-4 w-4" />
                          </Button>
                        </Link>
                      )}

                      {/* Delete Button */}
                      {canDeleteProduct && (
                        <Button
                          onClick={() => {
                            handleOpenDeleteModal(article);
                          }}
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        >
                          <span className="sr-only">Supprimer</span>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {hasArticles && (
        <div className="mt-6 flex items-center justify-between">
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

      {/* Create Product Modal */}
      <CreateProductModal
        open={showCreateModal}
        onOpenChange={setShowCreateModal}
      />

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
