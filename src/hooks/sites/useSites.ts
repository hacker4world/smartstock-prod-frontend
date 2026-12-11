import { SiteModel } from "@/models/Site.model";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useConstructionSiteStore } from "@/store/constructionSiteStore";
import { deleteConstructionSite } from "@/services/construction-site.service";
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

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [filterModal, setFilterModal] = useState(false);

  // Zustand store
  const {
    sites,
    total,
    page,
    pageSize,
    lastPage,
    searchQuery,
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

    // Search
    searchInput,
    setSearchInput,
    searchQuery,
    clearSearch,
    handleSearchSubmit,

    // Selected
    selectedSite,
    setSelectedSite,
    deleteError,
    handleOpenDeleteModal,

    // Modals
    showCreateModal,
    setShowCreateModal,
    showDeleteModal,
    setShowDeleteModal,
    filterModal,
    setFilterModal,

    // Actions
    handleConfirmDeleteSite,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshSites,
    handleClearError,
  };
}
