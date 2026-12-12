import { ManufacturerModel } from "@/models/Manufacturer.model";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useManufacturerStore } from "@/store/manufacturerStore";
import {
  deleteManufacturer,
  exportManufacturersToExcel,
} from "@/services/manufacturer.service";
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
  return "Erreur lors de la suppression du fabricant";
}

export function useManufacturers() {
  const [selectedManufacturer, setSelectedManufacturer] =
    useState<ManufacturerModel>();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [filterModal, setFilterModal] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Zustand store
  const {
    manufacturers,
    total,
    page,
    pageSize,
    lastPage,
    searchQuery,
    isFiltered,
    isLoading,
    error,
    fetchManufacturers,
    loadNextPage,
    loadPreviousPage,
    refreshManufacturers,
    setSearchQuery,
    searchManufacturers,
    clearSearch,
    clearFilters,
    removeManufacturer,
    clearError,
    reset,
  } = useManufacturerStore();

  // Search input local state (only for visual display in the input field)
  const [searchInput, setSearchInput] = useState("");

  // Always load page 1 fresh from the API on mount, and drop the page cache
  // (plus all listing state) as soon as the page is left.
  useEffect(() => {
    fetchManufacturers(true);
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

  // Triggered on Enter key press — performs the actual search API call
  const handleSearchSubmit = () => {
    setSearchQuery(searchInput);

    if (searchInput.trim() === "") {
      clearSearch();
    } else {
      searchManufacturers();
    }
  };

  // Handle delete
  const handleConfirmDeleteManufacturer = async (): Promise<boolean> => {
    if (!selectedManufacturer) return true;

    setDeleteError(null);
    try {
      await deleteManufacturer(selectedManufacturer.id);
      removeManufacturer(selectedManufacturer.id);
      toast.success("Fabricant supprimé avec succès");
      setShowDeleteModal(false);
      setSelectedManufacturer(undefined);
      return true;
    } catch (err: unknown) {
      const message = extractDeleteErrorMessage(err);
      setDeleteError(message);
      toast.error(message);
      return false;
    }
  };

  const handleOpenDeleteModal = (manufacturer: ManufacturerModel) => {
    setSelectedManufacturer(manufacturer);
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

  // Refresh list back to page 1 preserving search/filters
  const handleRefreshManufacturers = () => {
    if (!isLoading) {
      refreshManufacturers();
    }
  };

  // Clear error
  const handleClearError = () => {
    clearError();
  };

  // Download every manufacturer (all pages) as an Excel workbook.
  const handleExportExcel = async () => {
    if (isExporting) return;

    setIsExporting(true);
    try {
      const response = await exportManufacturersToExcel();
      saveExcelResponse(
        response,
        `fabricants-${new Date().toISOString().slice(0, 10)}.xlsx`,
      );
      toast.success("Export Excel généré avec succès");
    } catch (err: unknown) {
      toast.error(
        await getExcelExportErrorMessage(
          err,
          "Erreur lors de l'export des fabricants",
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
    manufacturers,
    total,
    page,
    pageSize,
    lastPage,
    isLoading,
    error,
    isFiltered,
    isExporting,

    // Search
    searchInput,
    setSearchInput,
    searchQuery,
    clearSearch,
    handleSearchSubmit,

    // Selected
    selectedManufacturer,
    setSelectedManufacturer,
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
    handleConfirmDeleteManufacturer,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshManufacturers,
    handleExportExcel,
    handleClearError,
    handleResetFilters,
  };
}
