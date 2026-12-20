import { SiteModel } from "@/models/Site.model";
import type { SiteAdvancedFilterKey } from "@/models/ConstructionSite.model";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useConstructionSiteStore } from "@/store/constructionSiteStore";
import {
  deleteConstructionSite,
  exportConstructionSitesToExcel,
} from "@/services/construction-site.service";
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
  return "Erreur lors de la suppression du chantier";
}

export function useSites() {
  const [selectedSite, setSelectedSite] = useState<SiteModel>();

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [filterModal, setFilterModal] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Zustand store
  const {
    sites,
    total,
    page,
    pageSize,
    lastPage,
    searchQuery,
    addressFilter,
    managerIdFilter,
    statusFilter,
    filterLabels,
    isFiltered,
    isLoading,
    error,
    fetchSites,
    loadNextPage,
    loadPreviousPage,
    refreshSites,
    setSearchQuery,
    searchSites,
    clearSearch,
    removeFilter,
    clearFilters,
    removeSite,
    clearError,
    reset,
  } = useConstructionSiteStore();

  // Search input local state (only for visual display in the input field)
  const [searchInput, setSearchInput] = useState("");

  // Always load page 1 fresh from the API on mount, and drop the page cache
  // (plus all listing state) as soon as the page is left.
  useEffect(() => {
    fetchSites(true);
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
      searchSites();
    }
  };

  // Handle delete
  const handleConfirmDeleteSite = async (): Promise<boolean> => {
    if (!selectedSite) return true;

    setDeleteError(null);
    try {
      await deleteConstructionSite(selectedSite.id);
      removeSite(selectedSite.id);
      toast.success("Chantier supprimé avec succès");
      setShowDeleteModal(false);
      setSelectedSite(undefined);
      return true;
    } catch (err: unknown) {
      const message = extractDeleteErrorMessage(err);
      setDeleteError(message);
      toast.error(message);
      return false;
    }
  };

  const handleOpenDeleteModal = (site: SiteModel) => {
    setSelectedSite(site);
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
  const handleRefreshSites = () => {
    if (!isLoading) {
      refreshSites();
    }
  };

  // Clear error
  const handleClearError = () => {
    clearError();
  };

  // Download every construction site (all pages) as an Excel workbook.
  const handleExportExcel = async () => {
    if (isExporting) return;

    setIsExporting(true);
    try {
      const response = await exportConstructionSitesToExcel();
      saveExcelResponse(
        response,
        `chantiers-${new Date().toISOString().slice(0, 10)}.xlsx`,
      );
      toast.success("Export Excel généré avec succès");
    } catch (err: unknown) {
      toast.error(
        await getExcelExportErrorMessage(
          err,
          "Erreur lors de l'export des chantiers",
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

  const handleClearSearch = () => {
    setSearchInput("");
    void clearSearch().catch(() => {});
  };

  const handleRemoveFilter = (key: SiteAdvancedFilterKey) => {
    void removeFilter(key).catch(() => {});
  };

  const advancedFilterCount =
    (addressFilter.trim() ? 1 : 0) +
    (managerIdFilter !== undefined ? 1 : 0) +
    (statusFilter !== undefined ? 1 : 0);

  return {
    // Data
    sites,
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
    handleClearSearch,
    handleResetFilters,

    // Advanced filters
    addressFilter,
    managerIdFilter,
    statusFilter,
    filterLabels,
    advancedFilterCount,
    handleRemoveFilter,

    // Selected
    selectedSite,
    setSelectedSite,
    deleteError,
    handleOpenDeleteModal,

    // Modals
    showDeleteModal,
    setShowDeleteModal,
    filterModal,
    setFilterModal,

    // Actions
    handleConfirmDeleteSite,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshSites,
    handleExportExcel,
    handleClearError,
  };
}
