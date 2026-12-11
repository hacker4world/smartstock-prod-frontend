import { SupplierModel } from "@/models/Supplier.model";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useSupplierStore } from "@/store/supplierStore";
import { deleteSupplier } from "@/services/supplier.service";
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
  return "Erreur lors de la suppression du fournisseur";
}

export function useSuppliers() {
  const [selectedSupplier, setSelectedSupplier] = useState<SupplierModel>();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [filterModal, setFilterModal] = useState(false);

  // Zustand store
  const {
    suppliers,
    total,
    page,
    pageSize,
    lastPage,
    searchQuery,
    isFiltered,
    isLoading,
    error,
    fetchSuppliers,
    loadNextPage,
    loadPreviousPage,
    refreshSuppliers,
    setSearchQuery,
    searchSuppliers,
    clearSearch,
    removeSupplier,
    clearError,
  } = useSupplierStore();

  // Search input local state (only for visual display in the input field)
  const [searchInput, setSearchInput] = useState("");

  // Load first page on mount if empty
  useEffect(() => {
    if (suppliers.length === 0 && !isLoading) {
      fetchSuppliers(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Triggered on Enter key press — performs the actual search API call
  const handleSearchSubmit = () => {
    setSearchQuery(searchInput);

    if (searchInput.trim() === "") {
      clearSearch();
    } else {
      searchSuppliers();
    }
  };

  // Handle delete
  const handleConfirmDeleteSupplier = async (): Promise<boolean> => {
    if (!selectedSupplier) return true;

    setDeleteError(null);
    try {
      await deleteSupplier(selectedSupplier.id);
      removeSupplier(selectedSupplier.id);
      toast.success("Fournisseur supprimé avec succès");
      setShowDeleteModal(false);
      setSelectedSupplier(undefined);
      return true;
    } catch (err: unknown) {
      const message = extractDeleteErrorMessage(err);
      setDeleteError(message);
      toast.error(message);
      return false;
    }
  };

  const handleOpenDeleteModal = (supplier: SupplierModel) => {
    setSelectedSupplier(supplier);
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
  const handleRefreshSuppliers = () => {
    if (!isLoading) {
      refreshSuppliers();
    }
  };

  // Clear error
  const handleClearError = () => {
    clearError();
  };

  return {
    // Data
    suppliers,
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
    selectedSupplier,
    setSelectedSupplier,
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
    handleConfirmDeleteSupplier,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshSuppliers,
    handleClearError,
  };
}
