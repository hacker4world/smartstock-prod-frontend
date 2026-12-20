import { useState, useEffect } from "react";
import { toast } from "sonner";
import {
  ReturnAdvancedFilterKey,
  ReturnEntity,
} from "@/models/return.model";
import { usePendingReturnStore } from "@/store/pendingReturnsStore";
import { removeReturn } from "@/services/return.service";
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
  return "Erreur lors de la suppression du retour";
}

export function usePendingReturns() {
  const store = usePendingReturnStore();

  const [searchInput, setSearchInput] = useState("");
  const [selectedReturn, setSelectedReturn] = useState<
    ReturnEntity | undefined
  >();
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Details modal
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedReturnForDetails, setSelectedReturnForDetails] = useState<
    ReturnEntity | undefined
  >();

  useEffect(() => {
    store.fetchReturns(true);
    return () => {
      store.reset();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the visible search box aligned with the store (e.g. when filters are
  // reset from the filter modal).
  useEffect(() => {
    setSearchInput(store.searchQuery);
  }, [store.searchQuery]);

  const handleSearchSubmit = () => {
    store.setSearchQuery(searchInput);
    if (searchInput.trim() === "") {
      void store.clearSearch().catch(() => {});
    } else {
      void store.searchReturns().catch(() => {});
    }
  };

  const handleClearSearch = () => {
    setSearchInput("");
    void store.clearSearch().catch(() => {});
  };

  const handleResetFilters = () => {
    setSearchInput("");
    void store.clearFilters().catch(() => {});
  };

  const handleRemoveFilter = (key: ReturnAdvancedFilterKey) => {
    void store.removeFilter(key).catch(() => {});
  };

  const advancedFilterCount = store.filters
    ? Object.values(store.filters).filter(
        (value) => value !== undefined && value !== null && value !== "",
      ).length
    : 0;

  const handleConfirmDelete = async (): Promise<boolean> => {
    if (!selectedReturn) return true;

    setDeleteError(null);
    setDeletingId(selectedReturn.id);
    try {
      await removeReturn(selectedReturn.id);
      store.removeReturn(selectedReturn.id);
      toast.success("Retour supprimé avec succès");
      setShowDeleteModal(false);
      setSelectedReturn(undefined);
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

  const handleOpenDeleteModal = (returnItem: ReturnEntity) => {
    setSelectedReturn(returnItem);
    setDeleteError(null);
    setShowDeleteModal(true);
  };

  const handleLoadNextPage = () => {
    if (!store.lastPage && !store.isLoading) store.loadNextPage();
  };

  const handleLoadPreviousPage = () => {
    if (store.page > 1 && !store.isLoading) store.loadPreviousPage();
  };

  // Refresh the list (page 1, keeping active search/filters)
  const handleRefreshReturns = () => {
    if (!store.isLoading) {
      store.fetchReturns(true);
    }
  };

  // Clear filters without surfacing an unhandled rejection. The store still
  // records the error so the page banner can display it.
  const handleClearFilters = () => {
    void store.clearFilters().catch(() => {});
  };

  return {
    returns: store.returns,
    total: store.total,
    page: store.page,
    pageSize: store.pageSize,
    lastPage: store.lastPage,
    isLoading: store.isLoading,
    error: store.error,
    isFiltered: store.isFiltered,
    searchInput,
    searchQuery: store.searchQuery,
    setSearchInput,
    handleSearchSubmit,
    handleClearSearch,
    handleResetFilters,
    filters: store.filters,
    filterLabels: store.filterLabels,
    advancedFilterCount,
    handleRemoveFilter,
    selectedReturn,
    setSelectedReturn,
    deleteError,
    handleOpenDeleteModal,
    showDeleteModal,
    setShowDeleteModal,
    deletingId,
    handleConfirmDelete,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshReturns,
    showDetailsModal,
    setShowDetailsModal,
    selectedReturnForDetails,
    setSelectedReturnForDetails,
    clearFilters: store.clearFilters,
    handleClearFilters,
  };
}
