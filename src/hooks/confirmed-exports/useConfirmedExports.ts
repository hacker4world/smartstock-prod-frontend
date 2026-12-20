import {
  ExportAdvancedFilterKey,
  ExportEntity,
} from "@/models/export.model";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useConfirmedExportStore } from "@/store/confirmedExportsStore";
import {
  exportExportsToExcel,
  removeExport,
} from "@/services/export.service";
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
  return "Erreur lors de la suppression de la sortie";
}

export function useConfirmedExports() {
  const [selectedExport, setSelectedExport] = useState<
    ExportEntity | undefined
  >();

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedExportForDetails, setSelectedExportForDetails] = useState<
    ExportEntity | undefined
  >();

  // Filter modal state
  const [showFilterModal, setShowFilterModal] = useState(false);
  const { isExporting, handleExportExcel } = useExcelExport(
    exportExportsToExcel,
    "sorties",
    "Erreur lors de l'export des sorties",
  );

  // Zustand store
  const {
    exports,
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
    fetchExports,
    loadNextPage,
    loadPreviousPage,
    setSearchQuery,
    searchExports,
    clearSearch,
    removeExport: removeExportFromStore,
    clearError,
    clearFilters,
    removeFilter,
    reset,
  } = useConfirmedExportStore();

  // Search input local state
  const [searchInput, setSearchInput] = useState("");

  // Always load a fresh first page on mount; drop everything on leave.
  useEffect(() => {
    fetchExports(true);
    return () => {
      reset();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the visible search box aligned with the store (e.g. after reset).
  useEffect(() => {
    setSearchInput(searchQuery);
  }, [searchQuery]);

  // Triggered on Enter key press
  const handleSearchSubmit = () => {
    setSearchQuery(searchInput);

    if (searchInput.trim() === "") {
      void clearSearch().catch(() => {});
    } else {
      void searchExports().catch(() => {});
    }
  };

  // Handle delete
  const handleConfirmDeleteExport = async (): Promise<boolean> => {
    if (!selectedExport) return true;

    setDeleteError(null);
    setDeletingId(selectedExport.id);
    try {
      await removeExport(selectedExport.id);
      removeExportFromStore(selectedExport.id);
      toast.success("Sortie supprimée avec succès");
      setShowDeleteModal(false);
      setSelectedExport(undefined);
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

  const handleOpenDeleteModal = (exportItem: ExportEntity) => {
    setSelectedExport(exportItem);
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

  // Refresh the list (page 1, keeping active search/filters)
  const handleRefreshExports = () => {
    if (!isLoading) {
      fetchExports(true);
    }
  };

  // Clear filters without surfacing an unhandled rejection. The store still
  // records the error so the page banner can display it.
  const handleClearFilters = () => {
    void clearFilters().catch(() => {});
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
  const handleRemoveFilter = (key: ExportAdvancedFilterKey) => {
    void removeFilter(key).catch(() => {});
  };

  // Number of advanced filter fields currently applied.
  const advancedFilterCount = filters
    ? Object.values(filters).filter(
        (value) => value !== undefined && value !== null && value !== "",
      ).length
    : 0;

  return {
    // Data
    exports,
    total,
    page,
    pageSize,
    lastPage,
    isLoading,
    error,
    isFiltered,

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
    selectedExport,
    setSelectedExport,
    deleteError,
    handleOpenDeleteModal,

    // Modals
    showDeleteModal,
    setShowDeleteModal,

    // Actions
    handleConfirmDeleteExport,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshExports,
    deletingId,
    showDetailsModal,
    setShowDetailsModal,
    selectedExportForDetails,
    setSelectedExportForDetails,

    // Filter modal
    showFilterModal,
    setShowFilterModal,
    clearFilters,
    handleClearFilters,
    clearError,
    isExporting,
    handleExportExcel,
  };
}
