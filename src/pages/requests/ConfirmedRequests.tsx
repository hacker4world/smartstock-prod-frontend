// src/pages/ConfirmedRequests.tsx
import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { StatusBanner } from "@/components/reusables/status-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RequestDetailsModal } from "@/components/modals/requests/RequestDetailsModal";
import { FilterConfirmedRequestsModal } from "@/components/modals/requests/FilterConfirmedRequestsModal";
import { TurnIntoExportModal } from "@/components/modals/requests/TurnIntoExport";
import { useConfirmedRequests } from "@/hooks/confirmed-requests/useConfirmedRequests";
import { ProductRequestEntity } from "@/models/request.model";
import {
  Calendar,
  Download,
  Filter,
  HardHat,
  Loader2,
  MessageSquare,
  Package,
  Search,
  Eye,
  ChevronLeft,
  ChevronRight,
  Truck,
  RefreshCw,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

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
    setSearchInput,
    handleSearchSubmit,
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
    handleClearFilters,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshRequests,
    isExporting,
    handleExportExcel,
  } = useConfirmedRequests();

  const hasRequests = requests.length > 0;

  const navigate = useNavigate();

  return (
    <DashboardLayout>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Management des demandes confirmées
          </h1>
          <p className="text-muted-foreground mt-1">
            Consultez et convertissez les demandes déjà confirmées en
            exportations.
          </p>
        </div>
        <Button
          onClick={handleExportExcel}
          variant="outline"
          disabled={isExporting}
          className="gap-2 border-border h-10 shadow-sm shrink-0"
        >
          {isExporting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          Exporter Excel
        </Button>
      </div>

      {/* Search & Actions */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher par observation..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSearchSubmit();
            }}
            className="pl-10 h-10 bg-background border-input shadow-sm focus-visible:ring-1"
          />
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="gap-2 border-border h-10 shadow-sm"
            onClick={handleRefreshRequests}
            disabled={isLoading}
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            Actualiser
          </Button>
          <Button
            variant="outline"
            className="gap-2 border-border h-10 shadow-sm"
            onClick={() => setShowFilterModal(true)}
          >
            <Filter className="h-4 w-4" />
            Filtres avancés
          </Button>
        </div>
      </div>

      {error && (
        <div className="mb-6">
          <StatusBanner
            variant="danger"
            title="Erreur"
            description={error}
            className="mb-4 relative"
          />
        </div>
      )}

      {isFiltered && (
        <div className="mb-4 flex items-center justify-between rounded-lg border border-primary/20 bg-primary/5 px-4 py-3">
          <p className="text-sm text-primary">
            Liste filtrée — {total} demande{total !== 1 ? "s" : ""} trouvée
            {total !== 1 ? "s" : ""}
          </p>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 text-xs"
            onClick={() => {
              setSearchInput("");
              handleClearFilters();
            }}
          >
            Réinitialiser
          </Button>
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <table className="w-full caption-bottom text-sm">
          <thead className="[&_tr]:border-b">
            <tr className="border-b border-border/50 bg-muted/30 transition-colors hover:bg-muted/40">
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <HardHat className="h-4 w-4 text-primary" />
                  <span className="uppercase text-xs tracking-wider">
                    Chantier
                  </span>
                </div>
              </th>
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-primary/70" />
                  <span className="uppercase text-xs tracking-wider">Date</span>
                </div>
              </th>
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-primary/70" />
                  <span className="uppercase text-xs tracking-wider">
                    Produits
                  </span>
                </div>
              </th>
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-primary/70" />
                  <span className="uppercase text-xs tracking-wider">
                    Observation
                  </span>
                </div>
              </th>
              <th className="h-12 px-6 text-right align-middle font-medium text-muted-foreground">
                <span className="uppercase text-xs tracking-wider">
                  Actions
                </span>
              </th>
            </tr>
          </thead>
          <tbody className="[&_tr:last-child]:border-0">
            {isLoading && requests.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">Chargement...</p>
                </td>
              </tr>
            ) : !hasRequests ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center">
                  <HardHat className="h-8 w-8 text-muted-foreground/40 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">
                    Aucune demande confirmée trouvée
                  </p>
                </td>
              </tr>
            ) : (
              requests.map((req) => (
                <tr
                  key={req.id}
                  className="border-b border-border/50 hover:bg-muted/50"
                >
                  <td className="px-6 py-4">
                    {req.constructionSite?.name || req.constructionSiteName || "—"}
                  </td>
                  <td className="px-6 py-4">
                    {req.date
                      ? new Date(req.date).toLocaleDateString("fr-FR")
                      : "—"}
                  </td>
                  <td className="px-6 py-4">
                    {req.requestItems?.length ?? 0} produit
                    {(req.requestItems?.length ?? 0) !== 1 ? "s" : ""}
                  </td>
                  <td className="px-6 py-4 max-w-[200px] truncate block">
                    {req.observation || "—"}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10"
                        onClick={() => {
                         navigate(`/article-requests/confirmed-requests/details/${req.id}`)
                        }}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10"
                        onClick={() => openConvertModal(req)}
                      >
                        <Truck className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {hasRequests && (
        <div className="mt-6 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {page} sur {Math.ceil(total / pageSize) || 1} — {total} demande
            {total !== 1 ? "s" : ""} au total
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || isLoading}
              className="gap-1"
              onClick={handleLoadPreviousPage}
            >
              <ChevronLeft className="h-4 w-4" />
              Précédent
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={lastPage || isLoading}
              className="gap-1"
              onClick={handleLoadNextPage}
            >
              Suivant
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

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
    </DashboardLayout>
  );
}
