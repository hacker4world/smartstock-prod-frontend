import { ImportListingView } from "@/components/imports/ImportListingView";
import { FilterPendingImportsModal } from "@/components/modals/imports/FilterPendingImportsModal";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { usePendingImports } from "@/hooks/pending-imports/usePendingImports";
import { PermissionName } from "@/models/permissions.enum";
import { useAuthStore } from "@/store/authStore";

export function PendingImports() {
  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canCreateImport = permissionSet.has(PermissionName.CREATE_IMPORT);
  const canViewImport = permissionSet.has(PermissionName.VIEW_IMPORT);
  const canDeleteImport = permissionSet.has(PermissionName.DENY_IMPORT);

  const {
    imports,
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
    selectedImport,
    setSelectedImport,
    deleteError,
    handleOpenDeleteModal,
    showDeleteModal,
    setShowDeleteModal,
    handleConfirmDeleteImport,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshImports,
    isExporting,
    handleExportExcel,
    deletingId,
    showFilterModal,
    setShowFilterModal,
  } = usePendingImports();

  return (
    <ImportListingView
      mode="pending"
      imports={imports}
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
      onRefresh={handleRefreshImports}
      onLoadNextPage={handleLoadNextPage}
      onLoadPreviousPage={handleLoadPreviousPage}
      onOpenDeleteModal={handleOpenDeleteModal}
      onExport={handleExportExcel}
      isExporting={isExporting}
      deletingId={deletingId}
      permissions={{
        canView: canViewImport,
        canDelete: canDeleteImport,
        canCreate: canCreateImport,
      }}
    >
      {/* Confirm Delete Modal */}
      <ConfirmDeleteModal
        title="Supprimer l'entrée"
        description="Voulez-vous vraiment supprimer cette entrée en attente ? Cette action est irréversible."
        error={deleteError}
        onOpenChange={(open) => {
          setShowDeleteModal(open);
          if (!open) setSelectedImport(undefined);
        }}
        onConfirm={handleConfirmDeleteImport}
        open={showDeleteModal}
      />

      {/* Filter Pending Imports Modal */}
      <FilterPendingImportsModal
        open={showFilterModal}
        onOpenChange={setShowFilterModal}
      />
    </ImportListingView>
  );
}
