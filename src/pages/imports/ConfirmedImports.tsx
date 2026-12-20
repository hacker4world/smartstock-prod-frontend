import { ImportListingView } from "@/components/imports/ImportListingView";
import { FilterConfirmedImportsModal } from "@/components/modals/imports/FilterConfirmedImportsModal";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { useConfirmedImports } from "@/hooks/confirmed-imports/useConfirmedImports";
import { PermissionName } from "@/models/permissions.enum";
import { useAuthStore } from "@/store/authStore";

export function ConfirmedImports() {
  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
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
    deletingId,
    showFilterModal,
    setShowFilterModal,
    isExporting,
    handleExportExcel,
  } = useConfirmedImports();

  return (
    <ImportListingView
      mode="confirmed"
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
      }}
    >
      {/* Confirm Delete Modal */}
      <ConfirmDeleteModal
        title="Supprimer l'entrée"
        description="Voulez-vous vraiment supprimer cette entrée confirmée ? Cette action est irréversible."
        error={deleteError}
        onOpenChange={(open) => {
          setShowDeleteModal(open);
          if (!open) setSelectedImport(undefined);
        }}
        onConfirm={handleConfirmDeleteImport}
        open={showDeleteModal}
      />

      {/* Filter Confirmed Imports Modal */}
      <FilterConfirmedImportsModal
        open={showFilterModal}
        onOpenChange={setShowFilterModal}
      />
    </ImportListingView>
  );
}
