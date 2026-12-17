// src/pages/ConfirmedReturns.tsx
import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { StatusBanner } from "@/components/reusables/status-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmedReturnDetailsModal } from "@/components/modals/returns/ConfirmedReturnDetailsModal";
import { FilterConfirmedReturnsModal } from "@/components/modals/returns/FilterConfirmedReturnsModal";
import { useConfirmedReturns } from "@/hooks/confirmed-returns/useConfirmedReturns";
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
  RefreshCw,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

export function ConfirmedReturns() {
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
    setSearchInput,
    handleSearchSubmit,
    showDetailsModal,
    setShowDetailsModal,
    selectedReturn,
    setSelectedReturn,
    showFilterModal,
    setShowFilterModal,
    handleClearFilters,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshReturns,
    isExporting,
    handleExportExcel,
  } = useConfirmedReturns();

  const hasReturns = returns.length > 0;

  const navigate = useNavigate();

  return (
    <DashboardLayout>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Management des retours confirmés
          </h1>
          <p className="text-muted-foreground mt-1">
            Consultez l'historique des retours déjà confirmés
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
            onClick={handleRefreshReturns}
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
            Liste filtrée — {total} retour{total !== 1 ? "s" : ""} trouvé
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
            {isLoading && returns.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center">
                  <Loader2 className="h-8 w-8 animate-spin mx-auto mb-3" />
                  <p>Chargement...</p>
                </td>
              </tr>
            ) : !hasReturns ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center">
                  <HardHat className="h-8 w-8 text-muted-foreground/40 mx-auto mb-3" />
                  <p>Aucun retour confirmé trouvé</p>
                </td>
              </tr>
            ) : (
              returns.map((ret) => (
                <tr
                  key={ret.id}
                  className="border-b border-border/50 hover:bg-muted/50"
                >
                  <td className="px-6 py-4">
                    {ret.constructionSite?.name || ret.constructionSiteName || "—"}
                  </td>
                  <td className="px-6 py-4">
                    {ret.date
                      ? new Date(ret.date).toLocaleDateString("fr-FR")
                      : "—"}
                  </td>
                  <td className="px-6 py-4">
                    {ret.returnItems?.length ?? 0} produit
                    {(ret.returnItems?.length ?? 0) !== 1 ? "s" : ""}
                  </td>
                  <td className="px-6 py-4 max-w-[200px] truncate block">
                    {ret.observation || "—"}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0"
                      onClick={() => {
                        navigate(
                          `/article-returns/confirmed-returns/${ret.id}`,
                        );
                      }}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {hasReturns && (
        <div className="mt-6 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {page} sur {Math.ceil(total / pageSize) || 1} — {total} retour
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

      {selectedReturn && (
        <ConfirmedReturnDetailsModal
          open={showDetailsModal}
          onOpenChange={setShowDetailsModal}
          returnData={selectedReturn}
        />
      )}

      <FilterConfirmedReturnsModal
        open={showFilterModal}
        onOpenChange={setShowFilterModal}
      />
    </DashboardLayout>
  );
}
