import { WarehouseModel } from "@/models/Warehouse.model";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useWarehouseStore } from "@/store/warehouseStore";
import {
  deleteWarehouse,
  exportWarehousesToExcel,
} from "@/services/warehouse.service";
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
  return "Erreur lors de la suppression du dépôt";
}

export function useWarehouses() {
  const [selectedWarehouse, setSelectedWarehouse] = useState<WarehouseModel>();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Zustand store
  const {
    warehouses,
    total,
    searchQuery,
    isFiltered,
    isLoading,
    error,
    fetchWarehouses,
    refreshWarehouses,
    setSearchQuery,
    searchWarehouses,
    clearSearch,
    removeWarehouse,
    clearError,
    reset,
  } = useWarehouseStore();

  // Search input local state (only for visual display in the input field)
  const [searchInput, setSearchInput] = useState("");

  // Always load the list fresh from the API on mount, and drop all listing
  // state as soon as the page is left.
  useEffect(() => {
    fetchWarehouses();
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
      searchWarehouses();
    }
  };

  // Handle delete
  const handleConfirmDeleteWarehouse = async (): Promise<boolean> => {
    if (!selectedWarehouse) return true;

    setDeleteError(null);
    try {
      await deleteWarehouse(selectedWarehouse.id);
      removeWarehouse(selectedWarehouse.id);
      toast.success("Dépôt supprimé avec succès");
      setShowDeleteModal(false);
      setSelectedWarehouse(undefined);
      return true;
    } catch (err: unknown) {
      const message = extractDeleteErrorMessage(err);
      setDeleteError(message);
      toast.error(message);
      return false;
    }
  };

  const handleOpenDeleteModal = (warehouse: WarehouseModel) => {
    setSelectedWarehouse(warehouse);
    setDeleteError(null);
    setShowDeleteModal(true);
  };

  // Clear error
  const handleClearError = () => {
    clearError();
  };

  // Download every warehouse (all pages) as an Excel workbook.
  const handleExportExcel = async () => {
    if (isExporting) return;

    setIsExporting(true);
    try {
      const response = await exportWarehousesToExcel();
      saveExcelResponse(
        response,
        `depots-${new Date().toISOString().slice(0, 10)}.xlsx`,
      );
      toast.success("Export Excel généré avec succès");
    } catch (err: unknown) {
      toast.error(
        await getExcelExportErrorMessage(
          err,
          "Erreur lors de l'export des dépôts",
        ),
      );
    } finally {
      setIsExporting(false);
    }
  };

  return {
    // Data
    warehouses,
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
    selectedWarehouse,
    setSelectedWarehouse,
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
    refreshWarehouses,
    handleConfirmDeleteWarehouse,
    handleExportExcel,
    handleClearError,
  };
}
