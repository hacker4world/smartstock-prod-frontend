import { useState } from "react";
import { ReturnListingView } from "@/components/returns/ReturnListingView";
import { FilterPendingReturnsModal } from "@/components/modals/returns/FilterPendingReturnsModal";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { usePendingReturns } from "@/hooks/pending-returns/usePendingReturns";
import { PermissionName } from "@/models/permissions.enum";
import { useAuthStore } from "@/store/authStore";

export function PendingReturns() {
  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canCreateReturn = permissionSet.has(PermissionName.ACCESS_RETURNS_PAGE);
  const canViewReturn = permissionSet.has(PermissionName.VIEW_RETURN);
  const canDeleteReturn = permissionSet.has(PermissionName.DENY_RETURN);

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
    selectedReturn,
    setSelectedReturn,
    deleteError,
    handleOpenDeleteModal,
    showDeleteModal,
    setShowDeleteModal,
    deletingId,
    handleConfirmDelete,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshReturns,
  } = usePendingReturns();

  const [showFilterModal, setShowFilterModal] = useState(false);

  return (
    <ReturnListingView
      mode="pending"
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
      onOpenDeleteModal={handleOpenDeleteModal}
      deletingId={deletingId}
      permissions={{
        canView: canViewReturn,
        canDelete: canDeleteReturn,
        canCreate: canCreateReturn,
      }}
    >
      {/* Confirm Delete Modal */}
      <ConfirmDeleteModal
        title="Supprimer le retour"
        description="Voulez-vous vraiment supprimer ce retour en attente ? Cette action est irréversible."
        error={deleteError}
        onOpenChange={(open) => {
          setShowDeleteModal(open);
          if (!open) setSelectedReturn(undefined);
        }}
        onConfirm={handleConfirmDelete}
        open={showDeleteModal}
      />

      {/* Filter Pending Returns Modal */}
      <FilterPendingReturnsModal
        open={showFilterModal}
        onOpenChange={setShowFilterModal}
      />
    </ReturnListingView>
  );
}
