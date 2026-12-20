import { ReturnListingView } from "@/components/returns/ReturnListingView";
import { FilterConfirmedReturnsModal } from "@/components/modals/returns/FilterConfirmedReturnsModal";
import { useConfirmedReturns } from "@/hooks/confirmed-returns/useConfirmedReturns";
import { PermissionName } from "@/models/permissions.enum";
import { useAuthStore } from "@/store/authStore";

export function ConfirmedReturns() {
  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canViewReturn = permissionSet.has(PermissionName.VIEW_RETURN);

  const {
    returns,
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
    handleRefreshReturns,
    showFilterModal,
    setShowFilterModal,
    isExporting,
    handleExportExcel,
  } = useConfirmedReturns();

  return (
    <ReturnListingView
      mode="confirmed"
      returns={returns}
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
      onRefresh={handleRefreshReturns}
      onLoadNextPage={handleLoadNextPage}
      onLoadPreviousPage={handleLoadPreviousPage}
      onOpenDeleteModal={() => {}}
      onExport={handleExportExcel}
      isExporting={isExporting}
      deletingId={null}
      permissions={{
        canView: canViewReturn,
        canDelete: false,
      }}
    >
      {/* Filter Confirmed Returns Modal */}
      <FilterConfirmedReturnsModal
        open={showFilterModal}
        onOpenChange={setShowFilterModal}
      />
    </ReturnListingView>
  );
}
