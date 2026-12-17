import { CategoryModel } from "@/models/Category.model";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useCategoryStore } from "@/store/categoryStore";
import {
  deleteCategory,
  exportCategoriesToExcel,
} from "@/services/category.service";
import {
  getExcelExportErrorMessage,
  saveExcelResponse,
} from "@/lib/excel-download";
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
  return "Erreur lors de la suppression de la catégorie";
}

export function useCategories() {
  const [selectedCategory, setSelectedCategory] = useState<CategoryModel>();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [filterModal, setFilterModal] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Zustand store
  const {
    categories,
    total,
    page,
    pageSize,
    lastPage,
    searchQuery,
    isFiltered,
    isLoading,
    error,
    fetchCategories,
    loadNextPage,
    loadPreviousPage,
    refreshCategories,
    setSearchQuery,
    searchCategories,
    clearSearch,
    clearFilters,
    removeCategory,
    clearError,
    reset,
  } = useCategoryStore();

  // Search input local state (only for visual display in the input field)
  const [searchInput, setSearchInput] = useState("");

  // Always load page 1 fresh from the API on mount, and drop the page cache
  // (plus all listing state) as soon as the page is left.
  useEffect(() => {
    fetchCategories(true);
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
      searchCategories();
    }
  };

  // Handle delete
  const handleConfirmDeleteCategory = async (): Promise<boolean> => {
    if (!selectedCategory) return true;

    setDeleteError(null);
    try {
      await deleteCategory(selectedCategory.id);
      removeCategory(selectedCategory.id);
      toast.success("Catégorie supprimée avec succès");
      setShowDeleteModal(false);
      setSelectedCategory(undefined);
      return true;
    } catch (err: unknown) {
      const message = extractDeleteErrorMessage(err);
      setDeleteError(message);
      toast.error(message);
      return false;
    }
  };

  const handleOpenDeleteModal = (category: CategoryModel) => {
    setSelectedCategory(category);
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
  const handleRefreshCategories = () => {
    if (!isLoading) {
      refreshCategories();
    }
  };

  // Clear error
  const handleClearError = () => {
    clearError();
  };

  // Download every category (all pages) as an Excel workbook.
  const handleExportExcel = async () => {
    if (isExporting) return;

    setIsExporting(true);
    try {
      const response = await exportCategoriesToExcel();
      saveExcelResponse(
        response,
        `categories-${new Date().toISOString().slice(0, 10)}.xlsx`,
      );
      toast.success("Export Excel généré avec succès");
    } catch (err: unknown) {
      toast.error(
        await getExcelExportErrorMessage(
          err,
          "Erreur lors de l'export des catégories",
        ),
      );
    } finally {
      setIsExporting(false);
    }
  };

  // Full reset: clear the search and every advanced filter, then reload page 1.
  const handleResetFilters = () => {
    setSearchInput("");
    void clearFilters().catch(() => {});
  };

  return {
    // Data
    categories,
    total,
    page,
    pageSize,
    lastPage,
    isLoading,
    error,
    isFiltered,
    isExporting,

    // Search
    searchInput,
    setSearchInput,
    searchQuery,
    clearSearch,
    handleSearchSubmit,
    handleResetFilters,

    // Selected
    selectedCategory,
    setSelectedCategory,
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
    handleConfirmDeleteCategory,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshCategories,
    handleExportExcel,
    handleClearError,
  };
}
