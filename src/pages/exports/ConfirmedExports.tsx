import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ExportListingView } from "@/components/exports/ExportListingView";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { FilterConfirmedExportsModal } from "@/components/modals/exports/FilterConfirmedExportsModal";
import { useConfirmedExports } from "@/hooks/confirmed-exports/useConfirmedExports";

export function ConfirmedExports() {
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
    isExporting,
    handleExportExcel,
  } = useConfirmedExports();

  return (
    <DashboardLayout>
      <ExportListingView
        mode="confirmed"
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
        onExport={handleExportExcel}
        isExporting={isExporting}
        deletingId={deletingId}
        permissions={{
          canView: true,
          canDelete: true,
        }}
      >
        {/* Confirm Delete Modal */}
        <ConfirmDeleteModal
          title="Supprimer la sortie"
          description="Voulez-vous vraiment supprimer cette sortie confirmée ? Cette action est irréversible."
          error={deleteError}
          onOpenChange={(open) => {
            setShowDeleteModal(open);
            if (!open) setSelectedExport(undefined);
          }}
          onConfirm={handleConfirmDeleteExport}
          open={showDeleteModal}
        />

        {/* Filter Confirmed Exports Modal */}
        <FilterConfirmedExportsModal
          open={showFilterModal}
          onOpenChange={setShowFilterModal}
        />
      </ExportListingView>
    </DashboardLayout>
  );
}
