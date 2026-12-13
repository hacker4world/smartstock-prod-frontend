// src/hooks/confirmed-returns/useConfirmedReturns.ts
import { useState, useEffect } from "react";
import { useConfirmedReturnStore } from "@/store/confirmedReturnsStore";
import { ReturnEntity } from "@/models/return.model";
import { exportReturnsToExcel } from "@/services/return.service";
import { useExcelExport } from "@/hooks/useExcelExport";

export function useConfirmedReturns() {
  const store = useConfirmedReturnStore();
  const [searchInput, setSearchInput] = useState("");
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedReturn, setSelectedReturn] = useState<
    ReturnEntity | undefined
  >();
  const [showFilterModal, setShowFilterModal] = useState(false);
  const { isExporting, handleExportExcel } = useExcelExport(
    exportReturnsToExcel,
    "retours",
    "Erreur lors de l'export des retours",
  );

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
    void useConfirmedReturnStore.getState().clearFilters().catch(() => {});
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
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshReturns,
    showDetailsModal,
    setShowDetailsModal,
    selectedReturn,
    setSelectedReturn,
    showFilterModal,
    setShowFilterModal,
    clearFilters: store.clearFilters,
    handleClearFilters,
    isExporting,
    handleExportExcel,
  };
}
