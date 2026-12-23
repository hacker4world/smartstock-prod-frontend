// src/pages/requests/PendingRequests.tsx
import { useState } from "react";
import { RequestListingView } from "@/components/requests/RequestListingView";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { RequestDetailsModal } from "@/components/modals/requests/RequestDetailsModal";
import { FilterPendingRequestsModal } from "@/components/modals/requests/FilterPendingRequestsModal";
import { usePendingRequests } from "@/hooks/pending-requests/usePendingRequests";
import { ProductRequestEntity } from "@/models/request.model";
import { PermissionName } from "@/models/permissions.enum";
import { useAuthStore } from "@/store/authStore";

export function PendingRequests() {
  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canCreateRequest = permissionSet.has(
    PermissionName.ACCESS_PENDING_REQUESTS_PAGE,
  );
  const canView = permissionSet.has(PermissionName.VIEW_PENDING_REQUEST);
  const canDelete = permissionSet.has(PermissionName.DELETE_PENDING_REQUEST);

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
    selectedRequest,
    setSelectedRequest,
    deleteError,
    handleOpenDeleteModal,
    showDeleteModal,
    setShowDeleteModal,
    deletingId,
    handleConfirmDelete,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshRequests,
  } = usePendingRequests();

  // ── Modals state ─────────────────────────────────
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedRequestForDetails, setSelectedRequestForDetails] = useState<
    ProductRequestEntity | undefined
  >();
  const [showFilterModal, setShowFilterModal] = useState(false);

  return (
    <RequestListingView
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
        canCreate: canCreateRequest,
      }}
    >
      <ConfirmDeleteModal
        title="Supprimer la demande"
        description="Voulez-vous vraiment supprimer cette demande ? Cette action est irréversible."
        error={deleteError}
        onOpenChange={(open) => {
          setShowDeleteModal(open);
          if (!open) setSelectedRequest(undefined);
        }}
        onConfirm={handleConfirmDelete}
        open={showDeleteModal}
      />

      {selectedRequestForDetails && (
        <RequestDetailsModal
          open={showDetailsModal}
          onOpenChange={setShowDetailsModal}
          requestData={selectedRequestForDetails}
        />
      )}

      <FilterPendingRequestsModal
        open={showFilterModal}
        onOpenChange={setShowFilterModal}
      />
    </RequestListingView>
  );
}
