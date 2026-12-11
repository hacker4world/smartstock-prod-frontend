import { useState, useEffect } from "react";
import { toast } from "sonner";
import { ReturnEntity } from "@/models/return.model";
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

  const handleSearchSubmit = () => {
    store.setSearchQuery(searchInput);
    if (searchInput.trim() === "") {
      store.clearSearch();
    } else {
      store.searchReturns();
    }
  };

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
    setSearchInput,
    handleSearchSubmit,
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
