import { Account } from "@/models/Account.model";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { usePendingAccountStore } from "@/store/pendingAccountStore";
import { acceptAccount, deleteAccount } from "@/services/account.service";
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
  return "Erreur lors de la suppression du compte";
}

export function usePendingAccounts() {
  const [selectedAccount, setSelectedAccount] = useState<Account>();

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [filterModal, setFilterModal] = useState(false);
  const [confirmingId, setConfirmingId] = useState<number | null>(null);

  // Zustand store
  const {
    accounts,
    total,
    page,
    pageSize,
    lastPage,
    searchQuery,
    isFiltered,
    isLoading,
    error,
    fetchAccounts,
    loadNextPage,
    loadPreviousPage,
    refreshAccounts,
    setSearchQuery,
    searchAccounts,
    clearSearch,
    removeAccount,
    clearError,
    reset,
  } = usePendingAccountStore();

  // Search input local state
  const [searchInput, setSearchInput] = useState("");

  // Load first page on mount
  useEffect(() => {
    fetchAccounts(true);
    return () => {
      reset();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Triggered on Enter key press
  const handleSearchSubmit = () => {
    setSearchQuery(searchInput);

    if (searchInput.trim() === "") {
      clearSearch();
    } else {
      searchAccounts();
    }
  };

  const handleConfirmAccount = async (account: Account) => {
    setConfirmingId(account.id);
    try {
      await acceptAccount(account.id);
      removeAccount(account.id);
      toast.success("Compte confirmé avec succès");
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Erreur lors de la confirmation du compte";
      toast.error(message);
    } finally {
      setConfirmingId(null);
    }
  };

  // Open confirm modal for a given account
  const handleOpenConfirmModal = (account: Account) => {
    setSelectedAccount(account);
    setShowConfirmModal(true);
  };

  // Confirm account from modal
  const handleConfirmAccountModal = async () => {
    if (!selectedAccount) return;

    await handleConfirmAccount(selectedAccount);
    setShowConfirmModal(false);
    setSelectedAccount(undefined);
  };

  // Handle delete
  const handleConfirmDeleteAccount = async (): Promise<boolean> => {
    if (!selectedAccount) return true;

    setDeleteError(null);
    try {
      await deleteAccount(selectedAccount.id);
      removeAccount(selectedAccount.id);
      toast.success("Compte supprimé avec succès");
      setShowDeleteModal(false);
      setSelectedAccount(undefined);
      return true;
    } catch (err: unknown) {
      const message = extractDeleteErrorMessage(err);
      setDeleteError(message);
      toast.error(message);
      return false;
    }
  };

  const handleOpenDeleteModal = (account: Account) => {
    setSelectedAccount(account);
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
  const handleRefreshAccounts = () => {
    if (!isLoading) {
      refreshAccounts();
    }
  };

  // Clear error
  const handleClearError = () => {
    clearError();
  };

  const handleClearSearch = () => {
    setSearchInput("");
    void clearSearch().catch(() => {});
  };

  const handleResetFilters = () => {
    handleClearSearch();
  };

  return {
    // Data
    accounts,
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
    handleClearSearch,
    handleResetFilters,

    // Selected
    selectedAccount,
    setSelectedAccount,
    deleteError,
    handleOpenDeleteModal,

    // Modals
    showDeleteModal,
    setShowDeleteModal,
    showConfirmModal,
    setShowConfirmModal,
    showDetailsModal,
    setShowDetailsModal,
    filterModal,
    setFilterModal,

    // Actions
    handleConfirmDeleteAccount,
    handleConfirmAccountModal,
    handleOpenConfirmModal,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshAccounts,
    handleClearError,
    handleConfirmAccount,
    confirmingId,
  };
}
