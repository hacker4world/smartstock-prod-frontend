import { ExportEntity } from "@/models/export.model";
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
    fetchExports,
    loadNextPage,
    loadPreviousPage,
    setSearchQuery,
    searchExports,
    clearSearch,
    removeExport: removeExportFromStore,
    clearError,
    clearFilters,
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

  // Triggered on Enter key press
  const handleSearchSubmit = () => {
    setSearchQuery(searchInput);

    if (searchInput.trim() === "") {
      clearSearch();
    } else {
      searchExports();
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

    // Search
    searchInput,
    setSearchInput,
    clearSearch,
    handleSearchSubmit,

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
