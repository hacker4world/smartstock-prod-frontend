import { useState } from "react";
import { PurchaseRequestListingView } from "@/components/purchase-requests/PurchaseRequestListingView";
import { FilterPurchaseRequestsModal } from "@/components/modals/purchase-requests/FilterPurchaseRequestsModal";
import { useConfirmedPurchaseRequests } from "@/hooks/purchase-requests/useConfirmedPurchaseRequests";
import { PermissionName } from "@/models/permissions.enum";
import { useAuthStore } from "@/store/authStore";

export function ConfirmedPurchaseRequests() {
  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canView = permissionSet.has(
    PermissionName.VIEW_CONFIRMED_PURCHASE_REQUEST,
  );
  const canExport = permissionSet.has(
    PermissionName.EXPORT_CONFIRMED_PURCHASE_REQUEST,
  );

  const {
    requests,
    total,
    page,
    pageSize,
    lastPage,
    isLoading,
    error,
    isFiltered,
    searchInput,
    searchQuery,
    setSearchInput,
    handleSearchSubmit,
    handleClearSearch,
    handleResetFilters,
    filters,
    filterLabels,
    advancedFilterCount,
    handleRemoveFilter,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshRequests,
    isExporting,
    handleExportExcel,
  } = useConfirmedPurchaseRequests();

  const [showFilterModal, setShowFilterModal] = useState(false);

  return (
    <PurchaseRequestListingView
      mode="confirmed"
      requests={requests}
      total={total}
      page={page}
      pageSize={pageSize}
      lastPage={lastPage}
      isLoading={isLoading}
      error={error}
      isFiltered={isFiltered}
      searchInput={searchInput}
      searchQuery={searchQuery}
      onSearchInputChange={setSearchInput}
      onSearchSubmit={handleSearchSubmit}
      onClearSearch={handleClearSearch}
      onResetFilters={handleResetFilters}
      filters={filters}
      filterLabels={filterLabels}
      advancedFilterCount={advancedFilterCount}
      onRemoveFilter={handleRemoveFilter}
      onOpenFilterModal={() => setShowFilterModal(true)}
      onRefresh={handleRefreshRequests}
      onLoadNextPage={handleLoadNextPage}
      onLoadPreviousPage={handleLoadPreviousPage}
      onExport={canExport ? handleExportExcel : undefined}
      isExporting={isExporting}
      permissions={{ canView }}
    >
      <FilterPurchaseRequestsModal
        open={showFilterModal}
        onOpenChange={setShowFilterModal}
        mode="confirmed"
      />
    </PurchaseRequestListingView>
  );
}
