import {
  PurchaseRequestAdvancedFilterKey,
  PurchaseRequestEntity,
} from "@/models/purchaseRequest.model";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { usePendingPurchaseRequestStore } from "@/store/purchaseRequestsStore";
import { removePurchaseRequest } from "@/services/purchaseRequest.service";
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
  return "Erreur lors de la suppression de la demande d’achat";
}

export function usePendingPurchaseRequests() {
  const [selectedRequest, setSelectedRequest] = useState<
    PurchaseRequestEntity | undefined
  >();
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");

  const store = usePendingPurchaseRequestStore();

  useEffect(() => {
    store.fetchRequests(true);
    return () => {
      store.reset();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  const handleClearSearch = () => {
    setSearchInput("");
    void store.clearSearch().catch(() => {});
  };

  const handleResetFilters = () => {
    setSearchInput("");
    void store.clearFilters().catch(() => {});
  };

  const handleRemoveFilter = (key: PurchaseRequestAdvancedFilterKey) => {
    void store.removeFilter(key).catch(() => {});
  };

  const handleConfirmDelete = async (): Promise<boolean> => {
    if (!selectedRequest) return true;

    setDeleteError(null);
    setDeletingId(selectedRequest.id);
    try {
      await removePurchaseRequest(selectedRequest.id);
      store.removeRequest(selectedRequest.id);
      toast.success("Demande d’achat supprimée avec succès");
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

  const handleOpenDeleteModal = (request: PurchaseRequestEntity) => {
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

  const handleRefreshRequests = () => {
    if (!store.isLoading) {
      store.fetchRequests(true);
    }
  };

  const advancedFilterCount = store.filters
    ? Object.values(store.filters).filter(
        (value) => value !== undefined && value !== null && value !== "",
      ).length
    : 0;

  return {
    requests: store.requests,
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
    selectedRequest,
    setSelectedRequest,
    deleteError,
    handleOpenDeleteModal,
    showDeleteModal,
    setShowDeleteModal,
    deletingId,
    handleConfirmDelete,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshRequests,
  };
}
