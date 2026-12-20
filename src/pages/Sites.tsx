import { SiteListingView } from "@/components/sites/SiteListingView";
import { FilterSitesModal } from "@/components/modals/sites/FilterSitesModal";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { useSites } from "@/hooks/sites/useSites";
import { PermissionName } from "@/models/permissions.enum";
import { useAuthStore } from "@/store/authStore";

export function Sites() {
  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canCreateSite = permissionSet.has(
    PermissionName.CREATE_CONSTRUCTION_SITE,
  );
  const canViewSite = permissionSet.has(PermissionName.VIEW_CONSTRUCTION_SITE);
  const canDeleteSite = permissionSet.has(
    PermissionName.DELETE_CONSTRUCTION_SITE,
  );

  const {
    sites,
    total,
    page,
    pageSize,
    lastPage,
    isLoading,
    error,
    isFiltered,
    isExporting,
    searchInput,
    searchQuery,
    setSearchInput,
    handleSearchSubmit,
    handleClearSearch,
    handleResetFilters,
    addressFilter,
    managerIdFilter,
    statusFilter,
    filterLabels,
    advancedFilterCount,
    handleRemoveFilter,
    selectedSite,
    setSelectedSite,
    showDeleteModal,
    setShowDeleteModal,
    filterModal,
    setFilterModal,
    handleConfirmDeleteSite,
    deleteError,
    handleOpenDeleteModal,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshSites,
    handleExportExcel,
  } = useSites();

  return (
    <SiteListingView
      sites={sites}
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
      addressFilter={addressFilter}
      managerIdFilter={managerIdFilter}
      statusFilter={statusFilter}
      filterLabels={filterLabels}
      advancedFilterCount={advancedFilterCount}
      onRemoveFilter={handleRemoveFilter}
      onOpenFilterModal={() => setFilterModal(true)}
      onRefresh={handleRefreshSites}
      onLoadNextPage={handleLoadNextPage}
      onLoadPreviousPage={handleLoadPreviousPage}
      onOpenDeleteModal={handleOpenDeleteModal}
      onExport={handleExportExcel}
      isExporting={isExporting}
      permissions={{
        canView: canViewSite,
        canDelete: canDeleteSite,
        canCreate: canCreateSite,
      }}
    >
      {/* Filter Sites Modal */}
      <FilterSitesModal
        open={filterModal}
        onOpenChange={(open) => setFilterModal(open)}
      />

      {/* Confirm Delete Modal */}
      <ConfirmDeleteModal
        title="Supprimer le chantier"
        description="Voulez-vous vraiment supprimer ce chantier ? Cette action est irréversible."
        error={deleteError}
        onOpenChange={(open) => {
          setShowDeleteModal(open);
          if (!open) setSelectedSite(undefined);
        }}
        onConfirm={handleConfirmDeleteSite}
        open={showDeleteModal}
      />
    </SiteListingView>
  );
}
