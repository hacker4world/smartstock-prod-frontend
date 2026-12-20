import {
  ImportAdvancedFilterKey,
  ImportResponse,
} from "@/models/import-export.dtos";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { usePendingImportStore } from "@/store/pendingImportStore";
import {
  deleteImport,
  exportImportsToExcel,
} from "@/services/import-export.service";
import { useExcelExport } from "@/hooks/useExcelExport";
import { isAxiosError } from "axios";

function extractDeleteErrorMessage(err: unknown): string {
  if (isAxiosError(err)) {
    if (err.response?.data?.message) {
      return err.response.data.message;
    }
    if (!err.response) {
      return "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.";
    }
  }
  return "Erreur lors de la suppression de l'entrée";
}

export function usePendingImports() {
  const [selectedImport, setSelectedImport] = useState<ImportResponse>();

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedImportForDetails, setSelectedImportForDetails] = useState<
    ImportResponse | undefined
  >();

  // ── NEW: Filter modal state ─────────────────────
  const [showFilterModal, setShowFilterModal] = useState(false);
  const { isExporting, handleExportExcel } = useExcelExport(
    () => exportImportsToExcel(false),
    "entrees-en-attente",
    "Erreur lors de l'export des entrées en attente",
  );

  // Zustand store
  const {
    imports,
    total,
    page,
    pageSize,
    lastPage,
    isFiltered,
    isLoading,
    error,
    searchQuery,
    filters,
    filterLabels,
    stats,
    statsLoading,
    statsError,
    fetchImports,
    refreshImports,
    fetchStats,
    loadNextPage,
    loadPreviousPage,
    setSearchQuery,
    searchImports,
    clearSearch,
    removeImport,
    clearError,
    clearFilters,
    removeFilter,
    reset,
  } = usePendingImportStore();

  // Search input local state
  const [searchInput, setSearchInput] = useState("");

  // Always load page 1 fresh from the API on mount, and drop the page cache
  // (plus all listing state) as soon as the page is left.
  useEffect(() => {
    fetchImports(true);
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

  // Triggered on Enter key press
  const handleSearchSubmit = () => {
    setSearchQuery(searchInput);

    if (searchInput.trim() === "") {
      void clearSearch().catch(() => {});
    } else {
      void searchImports().catch(() => {});
    }
  };

  // Handle delete
  const handleConfirmDeleteImport = async (): Promise<boolean> => {
    if (!selectedImport) return true;

    setDeleteError(null);
    setDeletingId(selectedImport.id);
    try {
      await deleteImport(selectedImport.id);
      removeImport(selectedImport.id);
      await fetchStats();
      toast.success("Entrée supprimée avec succès");
      setShowDeleteModal(false);
      setSelectedImport(undefined);
      return true;
    } catch (err: unknown) {
      const message = extractDeleteErrorMessage(err);
      setDeleteError(message);
      toast.error(message);
      return false;
    } finally {
      setDeletingId(null);
    }
  };

  const handleOpenDeleteModal = (importItem: ImportResponse) => {
    setSelectedImport(importItem);
    setDeleteError(null);
    setShowDeleteModal(true);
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

  // Refresh the list (page 1, keeping active search/filters) and the stats
  const handleRefreshImports = () => {
    if (!isLoading) {
      void refreshImports();
    }
  };

  const handleRetryStats = () => {
    if (!statsLoading) {
      void fetchStats();
    }
  };

  // Clear only the search query, preserving any active advanced filters.
  const handleClearSearch = () => {
    setSearchInput("");
    void clearSearch().catch(() => {});
  };

  // Reset the search and every advanced filter, then reload an unfiltered page 1.
  const handleResetFilters = () => {
    setSearchInput("");
    void clearFilters().catch(() => {});
  };

  // Remove a single advanced filter chip from the list.
  const handleRemoveFilter = (key: ImportAdvancedFilterKey) => {
    void removeFilter(key).catch(() => {});
  };

  // Number of advanced filter fields currently applied.
  const advancedFilterCount = filters
    ? Object.values(filters).filter(
        (value) => value !== undefined && value !== null && value !== "",
      ).length
    : 0;

  // Clear filters without surfacing an unhandled rejection. The store still
  // records the error so the page banner can display it.
  const handleClearFilters = () => {
    void clearFilters().catch(() => {});
  };

  return {
    // Data
    imports,
    total,
    page,
    pageSize,
    lastPage,
    isLoading,
    error,
    isFiltered,
    stats,
    statsLoading,
    statsError,

    // Search & filters
    searchInput,
    searchQuery,
    setSearchInput,
    clearSearch,
    handleSearchSubmit,
    handleClearSearch,
    handleResetFilters,
    filters,
    filterLabels,
    advancedFilterCount,
    handleRemoveFilter,

    // Selected
    selectedImport,
    setSelectedImport,
    deleteError,
    handleOpenDeleteModal,

    // Modals
    showDeleteModal,
    setShowDeleteModal,

    // Actions
    handleConfirmDeleteImport,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshImports,
    handleRetryStats,
    isExporting,
    handleExportExcel,
    deletingId,
    showDetailsModal,
    setShowDetailsModal,
    selectedImportForDetails,
    setSelectedImportForDetails,

    // ── NEW: Filter modal ─────────────────────────
    showFilterModal,
    setShowFilterModal,
    clearFilters,
    handleClearFilters,

    clearError,
  };
}
