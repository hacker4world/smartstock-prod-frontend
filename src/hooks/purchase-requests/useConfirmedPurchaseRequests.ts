import { useEffect, useState } from "react";
import { PurchaseRequestAdvancedFilterKey } from "@/models/purchaseRequest.model";
import { useConfirmedPurchaseRequestStore } from "@/store/purchaseRequestsStore";
import { exportPurchaseRequestsToExcel } from "@/services/purchaseRequest.service";
import { useExcelExport } from "@/hooks/useExcelExport";

export function useConfirmedPurchaseRequests() {
  const store = useConfirmedPurchaseRequestStore();
  const [searchInput, setSearchInput] = useState("");
  const { isExporting, handleExportExcel } = useExcelExport(
    exportPurchaseRequestsToExcel,
    "demandes-achat",
    "Erreur lors de l'export des demandes d’achat",
  );

  useEffect(() => {
    store.fetchRequests(true);
    return () => {
      store.reset();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  const handleClearSearch = () => {
    setSearchInput("");
    void store.clearSearch().catch(() => {});
  };

  const handleResetFilters = () => {
    setSearchInput("");
    void store.clearFilters().catch(() => {});
  };

  const handleRemoveFilter = (key: PurchaseRequestAdvancedFilterKey) => {
    void store.removeFilter(key).catch(() => {});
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

  const handleRefreshRequests = () => {
    if (!store.isLoading) {
      store.fetchRequests(true);
    }
  };

  const advancedFilterCount = store.filters
    ? Object.values(store.filters).filter(
        (value) => value !== undefined && value !== null && value !== "",
      ).length
    : 0;

  return {
    requests: store.requests,
    total: store.total,
    page: store.page,
    pageSize: store.pageSize,
    lastPage: store.lastPage,
    isLoading: store.isLoading,
    error: store.error,
    isFiltered: store.isFiltered,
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
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshRequests,
    isExporting,
    handleExportExcel,
  };
}
