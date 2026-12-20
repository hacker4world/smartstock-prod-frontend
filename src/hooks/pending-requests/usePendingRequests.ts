import {
  ProductRequestEntity,
  RequestAdvancedFilterKey,
} from "@/models/request.model";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { usePendingRequestStore } from "@/store/pendingRequestsStore";
import { removeRequest } from "@/services/request.service";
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
  return "Erreur lors de la suppression de la demande";
}

export function usePendingRequests() {
  const [selectedRequest, setSelectedRequest] = useState<
    ProductRequestEntity | undefined
  >();
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const store = usePendingRequestStore();

  const [searchInput, setSearchInput] = useState("");

  // Load the first page on mount and drop the listing data on leave.
  useEffect(() => {
    store.fetchRequests(true);
    return () => {
      store.reset();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the visible search box aligned with the store (e.g. after reset).
  useEffect(() => {
    setSearchInput(store.searchQuery);
  }, [store.searchQuery]);

  const handleSearchSubmit = () => {
    store.setSearchQuery(searchInput);
    if (searchInput.trim() === "") {
      void store.clearSearch().catch(() => {});
    } else {
      void store.searchRequests().catch(() => {});
    }
  };

  // Clear only the search query, preserving any active advanced filters.
  const handleClearSearch = () => {
    setSearchInput("");
    void store.clearSearch().catch(() => {});
  };

  // Reset the search and every advanced filter, then reload an unfiltered page 1.
  const handleResetFilters = () => {
    setSearchInput("");
    void store.clearFilters().catch(() => {});
  };

  // Remove a single advanced filter chip from the list.
  const handleRemoveFilter = (key: RequestAdvancedFilterKey) => {
    void store.removeFilter(key).catch(() => {});
  };

  const handleConfirmDelete = async (): Promise<boolean> => {
    if (!selectedRequest) return true;

    setDeleteError(null);
    setDeletingId(selectedRequest.id);
    try {
      await removeRequest(selectedRequest.id);
      store.removeRequest(selectedRequest.id);
      toast.success("Demande supprimée avec succès");
      setShowDeleteModal(false);
      setSelectedRequest(undefined);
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

  const handleOpenDeleteModal = (request: ProductRequestEntity) => {
    setSelectedRequest(request);
    setDeleteError(null);
    setShowDeleteModal(true);
  };

  const handleLoadNextPage = () => {
    if (!store.lastPage && !store.isLoading) {
      store.loadNextPage();
    }
  };

  const handleLoadPreviousPage = () => {
    if (store.page > 1 && !store.isLoading) {
      store.loadPreviousPage();
    }
  };

  // Refresh the list (page 1, keeping active search/filters)
  const handleRefreshRequests = () => {
    if (!store.isLoading) {
      store.fetchRequests(true);
    }
  };

  // Clear filters without surfacing an unhandled rejection. The store still
  // records the error so the page banner can display it.
  const handleClearFilters = () => {
    void store.clearFilters().catch(() => {});
  };

  // Number of advanced filter fields currently applied.
  const advancedFilterCount = store.filters
    ? Object.values(store.filters).filter(
        (value) => value !== undefined && value !== null && value !== "",
      ).length
    : 0;

  return {
    // Data
    requests: store.requests,
    total: store.total,
    page: store.page,
    pageSize: store.pageSize,
    lastPage: store.lastPage,
    isLoading: store.isLoading,
    error: store.error,
    isFiltered: store.isFiltered,

    // Search & filters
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
    clearSearch: store.clearSearch,

    // Delete
    selectedRequest,
    setSelectedRequest,
    deleteError,
    handleOpenDeleteModal,
    showDeleteModal,
    setShowDeleteModal,
    deletingId,
    handleConfirmDelete,

    // Pagination
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshRequests,

    // Filters
    clearFilters: store.clearFilters,
    handleClearFilters,
  };
}
