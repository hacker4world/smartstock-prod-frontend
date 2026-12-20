import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ExportListingView } from "@/components/exports/ExportListingView";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { FilterPendingExportsModal } from "@/components/modals/exports/FilterPendingExportsModal";
import { usePendingExports } from "@/hooks/pending-exports/usePendingExports";
import { PermissionName } from "@/models/permissions.enum";
import { useAuthStore } from "@/store/authStore";

export function PendingExports() {
  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canCreateExport = permissionSet.has(PermissionName.CREATE_EXPORT);
  const canViewExport = permissionSet.has(PermissionName.VIEW_EXPORT);
  const canDeleteExport = permissionSet.has(PermissionName.DENY_EXPORT);

  const {
    exports,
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
    selectedExport,
    setSelectedExport,
    deleteError,
    handleOpenDeleteModal,
    showDeleteModal,
    setShowDeleteModal,
    handleConfirmDeleteExport,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshExports,
    deletingId,
    showFilterModal,
    setShowFilterModal,
  } = usePendingExports();

  return (
    <DashboardLayout>
      <ExportListingView
        mode="pending"
        exports={exports}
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
        onRefresh={handleRefreshExports}
        onLoadNextPage={handleLoadNextPage}
        onLoadPreviousPage={handleLoadPreviousPage}
        onOpenDeleteModal={handleOpenDeleteModal}
        deletingId={deletingId}
        permissions={{
          canView: canViewExport,
          canDelete: canDeleteExport,
          canCreate: canCreateExport,
        }}
      >
        {/* Confirm Delete Modal */}
        <ConfirmDeleteModal
          title="Supprimer la sortie"
          description="Voulez-vous vraiment supprimer cette sortie en attente ? Cette action est irréversible."
          error={deleteError}
          onOpenChange={(open) => {
            setShowDeleteModal(open);
            if (!open) setSelectedExport(undefined);
          }}
          onConfirm={handleConfirmDeleteExport}
          open={showDeleteModal}
        />

        {/* Filter Pending Exports Modal */}
        <FilterPendingExportsModal
          open={showFilterModal}
          onOpenChange={setShowFilterModal}
        />
      </ExportListingView>
    </DashboardLayout>
  );
}
