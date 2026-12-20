// src/hooks/confirmed-requests/useConfirmedRequests.ts
import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { ProductRequestEntity, RequestAdvancedFilterKey } from "@/models/request.model";
import { useConfirmedRequestStore } from "@/store/confirmedRequestsStore";
import {
  exportRequestsToExcel,
  turnRequestIntoExport,
} from "@/services/request.service";
import { useExcelExport } from "@/hooks/useExcelExport";
import { useAuthStore } from "@/store/authStore"; // adjust the import path to your actual auth store
import axios from "axios";

export function useConfirmedRequests() {
  const store = useConfirmedRequestStore();

  // ── Search & Pagination ─────────────────────────
  const [searchInput, setSearchInput] = useState("");
  const { isExporting, handleExportExcel } = useExcelExport(
    exportRequestsToExcel,
    "demandes",
    "Erreur lors de l'export des demandes",
  );

  // Load the first page on mount and drop the listing data on leave.
  useEffect(() => {
    store.fetchRequests(true);
    return () => {
      store.reset();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the visible search box aligned with the store (e.g. after reset).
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

  // Clear only the search query, preserving any active advanced filters.
  const handleClearSearch = () => {
    setSearchInput("");
    void useConfirmedRequestStore.getState().clearSearch().catch(() => {});
  };

  // Reset the search and every advanced filter, then reload an unfiltered page 1.
  const handleResetFilters = () => {
    setSearchInput("");
    void useConfirmedRequestStore.getState().clearFilters().catch(() => {});
  };

  // Remove a single advanced filter chip from the list.
  const handleRemoveFilter = (key: RequestAdvancedFilterKey) => {
    void useConfirmedRequestStore.getState().removeFilter(key).catch(() => {});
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

  // Refresh the list (page 1, keeping active search/filters)
  const handleRefreshRequests = () => {
    if (!store.isLoading) {
      store.fetchRequests(true);
    }
  };

  // Clear filters without surfacing an unhandled rejection. The store still
  // records the error so the page banner can display it.
  const handleClearFilters = () => {
    void useConfirmedRequestStore.getState().clearFilters().catch(() => {});
  };

  // Number of advanced filter fields currently applied.
  const advancedFilterCount = store.filters
    ? Object.values(store.filters).filter(
        (value) => value !== undefined && value !== null && value !== "",
      ).length
    : 0;

  // ── Details modal ──────────────────────────────
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedRequestForDetails, setSelectedRequestForDetails] = useState<
    ProductRequestEntity | undefined
  >();

  // ── Convert to export modal ────────────────────
  const [showConvertModal, setShowConvertModal] = useState(false);
  const [requestToConvert, setRequestToConvert] = useState<
    ProductRequestEntity | undefined
  >();
  const [isConverting, setIsConverting] = useState(false);
  const [convertError, setConvertError] = useState<string | null>(null);

  // ── Filter modal ───────────────────────────────
  const [showFilterModal, setShowFilterModal] = useState(false);

  // ── Open convert modal (from table or details) ──
  const openConvertModal = useCallback((req: ProductRequestEntity) => {
    setRequestToConvert(req);
    setConvertError(null);
    setShowConvertModal(true);
  }, []);

  const closeConvertModal = useCallback(() => {
    setShowConvertModal(false);
    setRequestToConvert(undefined);
    setConvertError(null);
  }, []);

  // ── Handle conversion submission ───────────────
  const handleConvertSubmit = useCallback(
    async (payload: {
      transporterName: string;
      transporterMatricule: string;
      observation?: string;
      unitPrices: { productId: number; unitPrice: number }[];
    }) => {
      if (!requestToConvert) return;

      // Retrieve the current account ID from the auth store (same pattern as exports)
      const currentAccountId = useAuthStore.getState().account?.id;
      if (!currentAccountId) {
        toast.error(
          "Compte utilisateur introuvable. Veuillez vous reconnecter.",
        );
        return;
      }

      setIsConverting(true);
      setConvertError(null);

      try {
        await turnRequestIntoExport(requestToConvert.id, {
          ...payload,
          accountId: currentAccountId,
        });
        store.removeRequest(requestToConvert.id);
        toast.success("Demande convertie en exportation avec succès");
        closeConvertModal();
      } catch (err) {
        const message = axios.isAxiosError(err)
          ? err.response?.data?.message || err.message
          : "Erreur lors de la conversion";
        setConvertError(message);
      } finally {
        setIsConverting(false);
      }
    },
    [requestToConvert, store, closeConvertModal],
  );

  return {
    // Data
    requests: store.requests,
    total: store.total,
    page: store.page,
    pageSize: store.pageSize,
    lastPage: store.lastPage,
    isLoading: store.isLoading,
    error: store.error,
    isFiltered: store.isFiltered,

    // Search & filters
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

    // Pagination
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshRequests,

    // Filter
    showFilterModal,
    setShowFilterModal,
    handleClearFilters,

    // Details modal
    showDetailsModal,
    setShowDetailsModal,
    selectedRequestForDetails,
    setSelectedRequestForDetails,

    // Convert modal
    showConvertModal,
    requestToConvert,
    isConverting,
    convertError,
    openConvertModal,
    closeConvertModal,
    handleConvertSubmit,
    isExporting,
    handleExportExcel,
  };
}
