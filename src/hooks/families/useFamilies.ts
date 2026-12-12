import { FamilyModel } from "@/models/Family.model";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useFamilyStore } from "@/store/familyStore";
import {
  deleteFamily,
  exportFamiliesToExcel,
} from "@/services/family.service";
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
  return "Erreur lors de la suppression de la famille";
}

export function useFamilies() {
  const [selectedFamily, setSelectedFamily] = useState<FamilyModel>();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Zustand store
  const {
    families,
    total,
    isFiltered,
    isLoading,
    error,
    fetchFamilies,
    refreshFamilies,
    setSearchQuery,
    searchFamilies,
    clearSearch,
    removeFamily,
    clearError,
    reset,
  } = useFamilyStore();

  // Search input local state (only for visual display in the input field)
  const [searchInput, setSearchInput] = useState("");

  // Always load the list fresh from the API on mount, and drop all listing
  // state as soon as the page is left.
  useEffect(() => {
    fetchFamilies();
    return () => {
      reset();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Triggered on Enter key press — performs the actual search
  const handleSearchSubmit = () => {
    setSearchQuery(searchInput);

    if (searchInput.trim() === "") {
      clearSearch();
    } else {
      searchFamilies();
    }
  };

  // Handle delete
  const handleConfirmDeleteFamily = async (): Promise<boolean> => {
    if (!selectedFamily) return true;

    setDeleteError(null);
    try {
      await deleteFamily(selectedFamily.id);
      removeFamily(selectedFamily.id);
      toast.success("Famille supprimée avec succès");
      setShowDeleteModal(false);
      setSelectedFamily(undefined);
      return true;
    } catch (err: unknown) {
      const message = extractDeleteErrorMessage(err);
      setDeleteError(message);
      toast.error(message);
      return false;
    }
  };

  const handleOpenDeleteModal = (family: FamilyModel) => {
    setSelectedFamily(family);
    setDeleteError(null);
    setShowDeleteModal(true);
  };

  // Clear error
  const handleClearError = () => {
    clearError();
  };

  // Download every family (all pages) as an Excel workbook.
  const handleExportExcel = async () => {
    if (isExporting) return;

    setIsExporting(true);
    try {
      const response = await exportFamiliesToExcel();
      saveExcelResponse(
        response,
        `familles-${new Date().toISOString().slice(0, 10)}.xlsx`,
      );
      toast.success("Export Excel généré avec succès");
    } catch (err: unknown) {
      toast.error(
        await getExcelExportErrorMessage(
          err,
          "Erreur lors de l'export des familles",
        ),
      );
    } finally {
      setIsExporting(false);
    }
  };

  return {
    // Data
    families,
    total,
    isLoading,
    error,
    isFiltered,
    isExporting,

    // Search
    searchInput,
    setSearchInput,
    clearSearch,
    handleSearchSubmit,

    // Selected
    selectedFamily,
    setSelectedFamily,
    deleteError,
    handleOpenDeleteModal,

    // Modals
    showCreateModal,
    setShowCreateModal,
    showDeleteModal,
    setShowDeleteModal,
    showDetailsModal,
    setShowDetailsModal,

    // Actions
    refreshFamilies,
    handleConfirmDeleteFamily,
    handleExportExcel,
    handleClearError,
  };
}
