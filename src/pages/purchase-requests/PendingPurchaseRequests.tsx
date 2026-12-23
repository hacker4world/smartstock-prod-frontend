import { useState } from "react";
import { PurchaseRequestListingView } from "@/components/purchase-requests/PurchaseRequestListingView";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { FilterPurchaseRequestsModal } from "@/components/modals/purchase-requests/FilterPurchaseRequestsModal";
import { usePendingPurchaseRequests } from "@/hooks/purchase-requests/usePendingPurchaseRequests";
import { PermissionName } from "@/models/permissions.enum";
import { useAuthStore } from "@/store/authStore";

export function PendingPurchaseRequests() {
  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canCreate = permissionSet.has(
    PermissionName.CREATE_PENDING_PURCHASE_REQUEST,
  );
  const canView = permissionSet.has(
    PermissionName.VIEW_PENDING_PURCHASE_REQUEST,
  );
  const canDelete = permissionSet.has(
    PermissionName.DELETE_PENDING_PURCHASE_REQUEST,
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
    deleteError,
    handleOpenDeleteModal,
    showDeleteModal,
    setShowDeleteModal,
    deletingId,
    handleConfirmDelete,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshRequests,
  } = usePendingPurchaseRequests();

  const [showFilterModal, setShowFilterModal] = useState(false);

  return (
    <PurchaseRequestListingView
      mode="pending"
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
      onOpenDeleteModal={handleOpenDeleteModal}
      deletingId={deletingId}
      permissions={{
        canView,
        canDelete,
        canCreate,
      }}
    >
      <ConfirmDeleteModal
        title="Supprimer la demande d’achat"
        description="Voulez-vous vraiment supprimer cette demande d’achat ? Cette action est irréversible."
        error={deleteError}
        onOpenChange={(open) => {
          setShowDeleteModal(open);
        }}
        onConfirm={handleConfirmDelete}
        open={showDeleteModal}
      />

      <FilterPurchaseRequestsModal
        open={showFilterModal}
        onOpenChange={setShowFilterModal}
        mode="pending"
      />
    </PurchaseRequestListingView>
  );
}
