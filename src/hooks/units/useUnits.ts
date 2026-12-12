import { UnitModel } from "@/models/Unit.model";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useUnitStore } from "@/store/unitStore";
import { deleteUnit, exportUnitsToExcel } from "@/services/unit.service";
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
  return "Erreur lors de la suppression de l'unité";
}

export function useUnits() {
  const [selectedUnit, setSelectedUnit] = useState<UnitModel>();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Zustand store
  const {
    units,
    total,
    searchQuery,
    isFiltered,
    isLoading,
    error,
    fetchUnits,
    refreshUnits,
    setSearchQuery,
    searchUnits,
    clearSearch,
    removeUnit,
    clearError,
    reset,
  } = useUnitStore();

  // Search input local state (only for visual display in the input field)
  const [searchInput, setSearchInput] = useState("");

  // Always load the list fresh from the API on mount, and drop all listing
  // state as soon as the page is left.
  useEffect(() => {
    fetchUnits();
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
      searchUnits();
    }
  };

  // Handle delete
  const handleConfirmDeleteUnit = async (): Promise<boolean> => {
    if (!selectedUnit) return true;

    setDeleteError(null);
    try {
      await deleteUnit(selectedUnit.id);
      removeUnit(selectedUnit.id);
      toast.success("Unité supprimée avec succès");
      setShowDeleteModal(false);
      setSelectedUnit(undefined);
      return true;
    } catch (err: unknown) {
      const message = extractDeleteErrorMessage(err);
      setDeleteError(message);
      toast.error(message);
      return false;
    }
  };

  const handleOpenDeleteModal = (unit: UnitModel) => {
    setSelectedUnit(unit);
    setDeleteError(null);
    setShowDeleteModal(true);
  };

  // Clear error
  const handleClearError = () => {
    clearError();
  };

  // Download every unit (all pages) as an Excel workbook.
  const handleExportExcel = async () => {
    if (isExporting) return;

    setIsExporting(true);
    try {
      const response = await exportUnitsToExcel();
      saveExcelResponse(
        response,
        `unites-${new Date().toISOString().slice(0, 10)}.xlsx`,
      );
      toast.success("Export Excel généré avec succès");
    } catch (err: unknown) {
      toast.error(
        await getExcelExportErrorMessage(
          err,
          "Erreur lors de l'export des unités",
        ),
      );
    } finally {
      setIsExporting(false);
    }
  };

  return {
    // Data
    units,
    total,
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

    // Selected
    selectedUnit,
    setSelectedUnit,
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
    refreshUnits,
    handleConfirmDeleteUnit,
    handleExportExcel,
    handleClearError,
  };
}
