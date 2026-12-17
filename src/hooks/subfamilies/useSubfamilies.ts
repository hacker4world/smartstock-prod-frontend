import { SubfamilyModel } from "@/models/Subfamily.model";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useSubfamilyStore } from "@/store/subfamilyStore";
import {
  deleteSubfamily,
  exportSubfamiliesToExcel,
} from "@/services/subfamily.service";
import {
  getExcelExportErrorMessage,
  saveExcelResponse,
} from "@/lib/excel-download";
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
  return "Erreur lors de la suppression de la sous-famille";
}

export function useSubfamilies() {
  const [selectedSubfamily, setSelectedSubfamily] = useState<SubfamilyModel>();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [filterModal, setFilterModal] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Zustand store
  const {
    subfamilies,
    total,
    page,
    pageSize,
    lastPage,
    searchQuery,
    isFiltered,
    isLoading,
    error,
    fetchSubfamilies,
    loadNextPage,
    loadPreviousPage,
    refreshSubfamilies,
    setSearchQuery,
    searchSubfamilies,
    clearSearch,
    clearFilters,
    removeSubfamily,
    clearError,
    reset,
  } = useSubfamilyStore();

  // Search input local state (only for visual display in the input field)
  const [searchInput, setSearchInput] = useState("");

  // Always load page 1 fresh from the API on mount, and drop the page cache
  // (plus all listing state) as soon as the page is left.
  useEffect(() => {
    fetchSubfamilies(true);
    return () => {
      reset();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the visible search box aligned with the store. This clears the input
  // when the search or the filters are reset from outside this hook (e.g. the
  // filter modal calls `clearFilters`, which also clears the search query).
  useEffect(() => {
    setSearchInput(searchQuery);
  }, [searchQuery]);

  // Triggered on Enter key press — performs the actual search
  const handleSearchSubmit = () => {
    setSearchQuery(searchInput);

    if (searchInput.trim() === "") {
      clearSearch();
    } else {
      searchSubfamilies();
    }
  };

  // Handle delete
  const handleConfirmDeleteSubfamily = async (): Promise<boolean> => {
    if (!selectedSubfamily) return true;

    setDeleteError(null);
    try {
      await deleteSubfamily(selectedSubfamily.id);
      removeSubfamily(selectedSubfamily.id);
      toast.success("Sous-famille supprimée avec succès");
      setShowDeleteModal(false);
      setSelectedSubfamily(undefined);
      return true;
    } catch (err: unknown) {
      const message = extractDeleteErrorMessage(err);
      setDeleteError(message);
      toast.error(message);
      return false;
    }
  };

  const handleOpenDeleteModal = (subfamily: SubfamilyModel) => {
    setSelectedSubfamily(subfamily);
    setDeleteError(null);
    setShowDeleteModal(true);
  };

  // Clear error
  const handleClearError = () => {
    clearError();
  };

  // Load next page
  const handleLoadNextPage = () => {
    loadNextPage();
  };

  // Load previous page
  const handleLoadPreviousPage = () => {
    loadPreviousPage();
  };

  // Refresh list back to page 1 preserving search/filters
  const handleRefreshSubfamilies = () => {
    refreshSubfamilies();
  };

  // Download every subfamily (all pages) as an Excel workbook.
  const handleExportExcel = async () => {
    if (isExporting) return;

    setIsExporting(true);
    try {
      const response = await exportSubfamiliesToExcel();
      saveExcelResponse(
        response,
        `sous-familles-${new Date().toISOString().slice(0, 10)}.xlsx`,
      );
      toast.success("Export Excel généré avec succès");
    } catch (err: unknown) {
      toast.error(
        await getExcelExportErrorMessage(
          err,
          "Erreur lors de l'export des sous-familles",
        ),
      );
    } finally {
      setIsExporting(false);
    }
  };

  // Full reset: clear the search and every advanced filter, then reload page 1.
  const handleResetFilters = () => {
    setSearchInput("");
    void clearFilters().catch(() => {});
  };

  return {
    // Data
    subfamilies,
    total,
    isLoading,
    error,
    isFiltered,
    isExporting,

    // Pagination
    loadNextPage: handleLoadNextPage,
    loadPreviousPage: handleLoadPreviousPage,
    refreshSubfamilies: handleRefreshSubfamilies,
    hasMore: !useSubfamilyStore.getState().lastPage,

    // Search
    searchInput,
    setSearchInput,
    searchQuery,
    clearSearch,
    handleSearchSubmit,
    handleResetFilters,

    // Selected
    selectedSubfamily,
    setSelectedSubfamily,
    deleteError,
    handleOpenDeleteModal,

    // Modals
    showCreateModal,
    setShowCreateModal,
    showDeleteModal,
    setShowDeleteModal,
    showDetailsModal,
    setShowDetailsModal,
    filterModal,
    setFilterModal,

    // Actions
    handleConfirmDeleteSubfamily,
    handleExportExcel,
    handleClearError,
    fetchSubfamilies,
    page,
    pageSize,
    lastPage,
  };
}
