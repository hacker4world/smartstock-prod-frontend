import { ProductRequestEntity } from "@/models/request.model";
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

  const handleSearchSubmit = () => {
    store.setSearchQuery(searchInput);
    if (searchInput.trim() === "") {
      store.clearSearch();
    } else {
      store.searchRequests();
    }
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

    // Search
    searchInput,
    setSearchInput,
    handleSearchSubmit,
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
