// src/pages/requests/ConfirmedRequests.tsx
import { RequestListingView } from "@/components/requests/RequestListingView";
import { RequestDetailsModal } from "@/components/modals/requests/RequestDetailsModal";
import { FilterConfirmedRequestsModal } from "@/components/modals/requests/FilterConfirmedRequestsModal";
import { TurnIntoExportModal } from "@/components/modals/requests/TurnIntoExport";
import { useConfirmedRequests } from "@/hooks/confirmed-requests/useConfirmedRequests";

export function ConfirmedRequests() {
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
    showDetailsModal,
    setShowDetailsModal,
    selectedRequestForDetails,
    setSelectedRequestForDetails,
    showConvertModal,
    requestToConvert,
    isConverting,
    convertError,
    openConvertModal,
    closeConvertModal,
    handleConvertSubmit,
    showFilterModal,
    setShowFilterModal,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshRequests,
    isExporting,
    handleExportExcel,
  } = useConfirmedRequests();

  return (
    <RequestListingView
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
      onConvert={openConvertModal}
      onExport={handleExportExcel}
      isExporting={isExporting}
      permissions={{ canView: true }}
    >
      {/* Details Modal */}
      {selectedRequestForDetails && (
        <RequestDetailsModal
          open={showDetailsModal}
          onOpenChange={setShowDetailsModal}
          requestData={selectedRequestForDetails}
          onConvert={(req) => {
            setShowDetailsModal(false);
            openConvertModal(req);
          }}
        />
      )}

      {/* Turn into Export Modal */}
      {requestToConvert && (
        <TurnIntoExportModal
          open={showConvertModal}
          onOpenChange={(open) => {
            if (!open) closeConvertModal();
          }}
          request={requestToConvert}
          isSubmitting={isConverting}
          error={convertError}
          onSubmit={handleConvertSubmit}
        />
      )}

      {/* Filter Modal */}
      <FilterConfirmedRequestsModal
        open={showFilterModal}
        onOpenChange={setShowFilterModal}
      />
    </RequestListingView>
  );
}
