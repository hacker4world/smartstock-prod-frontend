import { ArticleModel } from "@/models/Product.model";
import { productClient } from "@/services/product.service";
import { useProductStore } from "@/store/productStore";
import { useEffect, useState } from "react";
import { toast } from "sonner";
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
  return "Erreur lors de la suppression";
}

export function useArticles() {
  const [selectedArticle, setSelectedArticle] = useState<ArticleModel>();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [filterModal, setFilterModal] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Zustand store
  const {
    articles,
    total,
    page,
    pageSize,
    lastPage,
    stats,
    statsLoading,
    statsError,
    searchQuery,
    isFiltered,
    isLoading,
    error,
    fetchArticles,
    fetchStats,
    loadNextPage,
    loadPreviousPage,
    refreshArticles,
    setSearchQuery,
    searchArticles,
    clearSearch,
    removeArticle,
    clearError,
  } = useProductStore();

  // Search input local state (only for visual display in the input field)
  const [searchInput, setSearchInput] = useState("");

  // Load first page on mount if empty
  useEffect(() => {
    if (articles.length === 0 && !isLoading) {
      fetchArticles(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load dashboard stats once on mount
  useEffect(() => {
    if (!stats) {
      fetchStats();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Triggered on Enter key press — performs the actual search API call
  const handleSearchSubmit = () => {
    setSearchQuery(searchInput);

    if (searchInput.trim() === "") {
      clearSearch();
    } else {
      searchArticles();
    }
  };

  // Handle delete
  const handleConfirmDeleteArticle = async (): Promise<boolean> => {
    if (!selectedArticle) return true;

    setDeleteError(null);

    try {
      await productClient.delete(selectedArticle.id);
      removeArticle(selectedArticle.id);
      // Keep the dashboard counters in sync with the deletion.
      await fetchStats();
      toast("Produit supprimé avec succès");
      setShowDeleteModal(false);
      setSelectedArticle(undefined);
      return true;
    } catch (err: unknown) {
      const message = extractDeleteErrorMessage(err);
      setDeleteError(message);
      toast(message);
      return false;
    }
  };

  const handleOpenDeleteModal = (article: ArticleModel) => {
    setSelectedArticle(article);
    setDeleteError(null);
    setShowDeleteModal(true);
  };

  const handleClearDeleteError = () => {
    setDeleteError(null);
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
  const handleRefreshArticles = () => {
    if (!isLoading) {
      refreshArticles();
    }
  };

  // Retry the dashboard stats after a failure
  const handleRetryStats = () => {
    if (!statsLoading) {
      fetchStats();
    }
  };

  // Clear error
  const handleClearError = () => {
    clearError();
  };

  return {
    // Data
    articles,
    total,
    page,
    pageSize,
    lastPage,
    stats,
    statsLoading,
    statsError,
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
    selectedArticle,
    setSelectedArticle,
    deleteError,
    handleClearDeleteError,

    // Modals
    showCreateModal,
    setShowCreateModal,
    showDeleteModal,
    setShowDeleteModal,
    filterModal,
    setFilterModal,

    // Actions
    handleConfirmDeleteArticle,
    handleOpenDeleteModal,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshArticles,
    handleRetryStats,
    handleClearError,
  };
}
