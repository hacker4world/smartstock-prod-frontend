import { Account, AccountAdvancedFilterKey } from "@/models/Account.model";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useVerifiedAccountStore } from "@/store/verifiedAccountStore";
import { deleteAccount } from "@/services/account.service";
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

export function useVerifiedAccounts() {
  const [selectedAccount, setSelectedAccount] = useState<Account>();

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [filterModal, setFilterModal] = useState(false);

  // Zustand store
  const {
    accounts,
    total,
    page,
    pageSize,
    lastPage,
    searchQuery,
    firstnameFilter,
    lastnameFilter,
    usernameFilter,
    roleFilter,
    filterLabels,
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
    clearFilters,
    removeFilter,
    removeAccount,
    clearError,
    reset,
  } = useVerifiedAccountStore();

  // Search input local state (only for visual display in the input field)
  const [searchInput, setSearchInput] = useState("");

  // Load first page on mount
  useEffect(() => {
    fetchAccounts(true);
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
      searchAccounts();
    }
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

  // Full reset: clear the search and every advanced filter, then reload page 1.
  const handleResetFilters = () => {
    setSearchInput("");
    void clearFilters().catch(() => {});
  };

  const handleClearSearch = () => {
    setSearchInput("");
    void clearSearch().catch(() => {});
  };

  const handleRemoveFilter = (key: AccountAdvancedFilterKey) => {
    void removeFilter(key).catch(() => {});
  };

  const advancedFilterCount =
    (firstnameFilter.trim() ? 1 : 0) +
    (lastnameFilter.trim() ? 1 : 0) +
    (usernameFilter.trim() ? 1 : 0) +
    (roleFilter !== null ? 1 : 0);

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

    // Advanced filters
    firstnameFilter,
    lastnameFilter,
    usernameFilter,
    roleFilter,
    filterLabels,
    advancedFilterCount,
    handleRemoveFilter,

    // Selected
    selectedAccount,
    setSelectedAccount,
    deleteError,
    handleOpenDeleteModal,

    // Modals
    showDeleteModal,
    setShowDeleteModal,
    showDetailsModal,
    setShowDetailsModal,
    filterModal,
    setFilterModal,

    // Actions
    handleConfirmDeleteAccount,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshAccounts,
    handleClearError,
  };
}
