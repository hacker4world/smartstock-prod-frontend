import { ArticleModel, StockTypeFilter } from "@/models/Product.model";
import { productClient } from "@/services/product.service";
import { useProductStore } from "@/store/productStore";
import {
  getExcelExportErrorMessage,
  saveExcelResponse,
} from "@/lib/excel-download";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { isAxiosError } from "axios";

/** Safely reads an optional filter value from the store. */
const cleanFilter = (value?: string): string => (value ?? "").trim();

function extractDeleteErrorMessage(err: unknown): string {
  if (isAxiosError(err)) {
    if (err.response?.data?.message) {
      return err.response.data.message;
    }
    if (!err.response) {
      return "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.";
    }
  }
  return "Erreur lors de la suppression";
}

export function useArticles() {
  const [searchParams] = useSearchParams();
  const [selectedArticle, setSelectedArticle] = useState<ArticleModel>();

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [filterModal, setFilterModal] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  // Zustand store
  const {
    articles,
    total,
    page,
    pageSize,
    lastPage,
    stats,
    statsLoading,
    statsError,
    searchQuery,
    stockTypeFilter,
    isFiltered,
    currentStockFilter,
    minimumStockFilter,
    averagePriceFilter,
    unitFilter,
    unitFilterLabel,
    warehouseFilter,
    warehouseFilterLabel,
    categoryFilter,
    categoryFilterLabel,
    isLoading,
    error,
    fetchArticles,
    fetchStats,
    loadNextPage,
    loadPreviousPage,
    refreshArticles,
    setSearchQuery,
    setStockTypeFilter,
    setCurrentStockFilter,
    setMinimumStockFilter,
    setAveragePriceFilter,
    setUnitFilter,
    setWarehouseFilter,
    setCategoryFilter,
    setFilterLabels,
    searchArticles,
    clearSearch,
    clearFilters,
    applyFilters,
    removeArticle,
    clearError,
    reset,
  } = useProductStore();

  // Search input local state (only for visual display in the input field)
  const [searchInput, setSearchInput] = useState("");

  // Always load page 1 fresh from the API on mount, and drop the page cache
  // (plus all listing state) as soon as the page is left.
  // A `?stockType=limited|out_of_stock` query param (used by the overview deep
  // links) is applied before the first fetch so the list is filtered directly.
  useEffect(() => {
    const requestedStockType = searchParams.get("stockType");
    if (
      requestedStockType === "limited" ||
      requestedStockType === "out_of_stock"
    ) {
      setStockTypeFilter(requestedStockType);
      void applyFilters().catch(() => {});
    } else {
      fetchArticles(true);
    }
    return () => {
      reset();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load dashboard stats once on mount
  useEffect(() => {
    if (!stats) {
      fetchStats();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the visible search box aligned with the store. This clears the input
  // when the search or the filters are reset from outside this hook (e.g. the
  // filter modal calls `clearFilters`, which also clears the search query).
  useEffect(() => {
    setSearchInput(searchQuery);
  }, [searchQuery]);

  // Triggered on Enter key press — performs the actual search API call
  const handleSearchSubmit = () => {
    setSearchQuery(searchInput);

    if (searchInput.trim() === "") {
      clearSearch();
    } else {
      searchArticles();
    }
  };

  // Handle delete
  const handleConfirmDeleteArticle = async (): Promise<boolean> => {
    if (!selectedArticle) return true;

    setDeleteError(null);

    try {
      await productClient.delete(selectedArticle.id);
      removeArticle(selectedArticle.id);
      // Keep the dashboard counters in sync with the deletion.
      await fetchStats();
      toast("Produit supprimé avec succès");
      setShowDeleteModal(false);
      setSelectedArticle(undefined);
      return true;
    } catch (err: unknown) {
      const message = extractDeleteErrorMessage(err);
      setDeleteError(message);
      toast(message);
      return false;
    }
  };

  const handleOpenDeleteModal = (article: ArticleModel) => {
    setSelectedArticle(article);
    setDeleteError(null);
    setShowDeleteModal(true);
  };

  const handleClearDeleteError = () => {
    setDeleteError(null);
  };

  // Download every product (all pages, not just the visible one) as an
  // Excel workbook built by the backend.
  const handleExportExcel = async () => {
    if (isExporting) return;

    setIsExporting(true);
    try {
      const response = await productClient.exportToExcel();
      saveExcelResponse(
        response,
        `produits-${new Date().toISOString().slice(0, 10)}.xlsx`,
      );
      toast("Export Excel généré avec succès");
    } catch (err: unknown) {
      toast(
        await getExcelExportErrorMessage(
          err,
          "Erreur lors de l'export des produits",
        ),
      );
    } finally {
      setIsExporting(false);
    }
  };

  // Handle next page
  const handleLoadNextPage = () => {
    if (!lastPage && !isLoading) {
      loadNextPage();
    }
  };

  // Handle previous page
  const handleLoadPreviousPage = () => {
    if (page > 1 && !isLoading) {
      loadPreviousPage();
    }
  };

  // Refresh list back to page 1 preserving search/filters
  const handleRefreshArticles = () => {
    if (!isLoading) {
      refreshArticles();
    }
  };

  // Retry the dashboard stats after a failure
  const handleRetryStats = () => {
    if (!statsLoading) {
      fetchStats();
    }
  };

  // Clear error
  const handleClearError = () => {
    clearError();
  };

  // Reset the search and every advanced filter, then reload an unfiltered
  // page 1 from the API. `clearFilters` re-throws so the filter modal can show
  // an inline error; here we surface it through the store banner instead.
  const handleResetFilters = () => {
    setSearchInput("");
    void clearFilters().catch(() => {});
  };

  // Apply or clear the stock-type filter from the analytics cards while
  // keeping the search query and advanced modal filters intact.
  const handleStockTypeFilterChange = (value: StockTypeFilter) => {
    if (stockTypeFilter === value) return;
    setStockTypeFilter(value);
    void applyFilters().catch(() => {});
  };

  // Clear only the search query, preserving any active advanced filters.
  const handleClearSearch = () => {
    setSearchInput("");
    void clearSearch().catch(() => {});
  };

  // Number of advanced filter fields (modal) currently applied.
  const advancedFilterCount = [
    currentStockFilter,
    minimumStockFilter,
    averagePriceFilter,
    unitFilter,
    warehouseFilter,
    categoryFilter,
  ].filter((value) => cleanFilter(value) !== "").length;

  // Remove a single advanced filter chip from the list.
  const handleRemoveFilter = (key: AdvancedFilterKey) => {
    switch (key) {
      case "stock":
        setCurrentStockFilter("");
        break;
      case "minimumStock":
        setMinimumStockFilter("");
        break;
      case "averagePrice":
        setAveragePriceFilter("");
        break;
      case "unit":
        setUnitFilter("");
        setFilterLabels({ unitFilterLabel: "" });
        break;
      case "warehouse":
        setWarehouseFilter("");
        setFilterLabels({ warehouseFilterLabel: "" });
        break;
      case "category":
        setCategoryFilter("");
        setFilterLabels({ categoryFilterLabel: "" });
        break;
    }
    void applyFilters().catch(() => {});
  };

  return {
    // Data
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

    // Search
    searchInput,
    setSearchInput,
    searchQuery,
    clearSearch,
    handleSearchSubmit,
    handleClearSearch,

    // Selected
    selectedArticle,
    setSelectedArticle,
    deleteError,
    handleClearDeleteError,

    // Modals
    showDeleteModal,
    setShowDeleteModal,
    filterModal,
    setFilterModal,

    // Actions
    handleConfirmDeleteArticle,
    handleOpenDeleteModal,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshArticles,
    handleRetryStats,
    handleExportExcel,
    handleClearError,
    handleResetFilters,
    handleStockTypeFilterChange,
    handleRemoveFilter,
  };
}

export type AdvancedFilterKey =
  | "stock"
  | "minimumStock"
  | "averagePrice"
  | "unit"
  | "warehouse"
  | "category";
