import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { FilterConfirmedImportsModal } from "@/components/modals/imports/FilterConfirmedImportsModal";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { StatusBanner } from "@/components/reusables/status-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useConfirmedImports } from "@/hooks/confirmed-imports/useConfirmedImports";
import { ImportResponse } from "@/models/import-export.dtos";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";
import {
  Box,
  Calendar,
  Download,
  Factory,
  FileSpreadsheet,
  Loader2,
  MessageSquare,
  Search,
  Trash2,
  User,
  Warehouse,
  ChevronLeft,
  ChevronRight,
  Filter,
  Eye,
  RefreshCw,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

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
    setSearchInput,
    clearSearch,
    handleSearchSubmit,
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
    handleClearFilters,
    isExporting,
    handleExportExcel,
  } = useConfirmedImports();

  const totalPages = Math.ceil(total / pageSize);
  const hasImports = imports.length > 0;

  const navigate = useNavigate();

  return (
    <DashboardLayout>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Management des entrées confirmées
          </h1>
          <p className="text-muted-foreground mt-1">
            Gérez les entrées confirmées enregistrées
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

      {/* Search & Actions Bar */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher par observation..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleSearchSubmit();
              }
            }}
            className="pl-10 h-10 bg-background border-input shadow-sm focus-visible:ring-1"
          />
          {isLoading && (
            <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
          )}
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="gap-2 border-border h-10 shadow-sm"
            onClick={handleRefreshImports}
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

      {/* Error Banner */}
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

      {/* Filtered List Indicator */}
      {isFiltered && (
        <div className="mb-4 flex items-center justify-between rounded-lg border border-primary/20 bg-primary/5 px-4 py-3">
          <p className="text-sm text-primary">
            Liste filtrée — {total} entrée{total !== 1 ? "s" : ""} trouvée
            {total !== 1 ? "s" : ""}
          </p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearchInput("");
              handleClearFilters();
            }}
            className="h-8 text-xs"
          >
            Réinitialiser
          </Button>
        </div>
      )}

      {/* Imports Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <table className="w-full caption-bottom text-sm">
          <thead className="[&_tr]:border-b">
            <tr className="border-b border-border/50 bg-muted/30 transition-colors hover:bg-muted/40">
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-primary" />
                  <span className="uppercase text-xs tracking-wider">
                    Magasinier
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
                  <FileSpreadsheet className="h-4 w-4 text-primary/70" />
                  <span className="uppercase text-xs tracking-wider">
                    Fournisseur
                  </span>
                </div>
              </th>
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Factory className="h-4 w-4 text-primary/70" />
                  <span className="uppercase text-xs tracking-wider">
                    Fabricant
                  </span>
                </div>
              </th>
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Box className="h-4 w-4 text-primary/70" />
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
            {isLoading && imports.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      Chargement des entrées confirmées...
                    </p>
                  </div>
                </td>
              </tr>
            ) : !hasImports ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <Warehouse className="h-8 w-8 text-muted-foreground/40" />
                    <p className="text-sm text-muted-foreground">
                      Aucune entrée confirmée trouvée
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              imports.map((imp: ImportResponse) => (
                <tr
                  key={imp.id}
                  className="border-b border-border/50 transition-colors hover:bg-muted/50"
                >
                  <td className="px-6 py-4 align-middle">
                    <span className="font-medium text-foreground">
                      {imp.account
                        ? `${imp.account.firstname} ${imp.account.lastname}`
                        : "—"}
                    </span>
                  </td>
                  <td className="px-6 py-4 align-middle">
                    <span className="text-foreground/80">
                      {new Date(imp.date).toLocaleDateString("fr-FR")}
                    </span>
                  </td>
                  <td className="px-6 py-4 align-middle">
                    <span className="font-medium text-foreground">
                      {imp.supplier?.name ?? "—"}
                    </span>
                  </td>
                  <td className="px-6 py-4 align-middle">
                    <span className="text-foreground/80">
                      {imp.manufacturer?.name ?? "—"}
                    </span>
                  </td>
                  <td className="px-6 py-4 align-middle">
                    <span className="text-foreground/80">
                      {imp.importItems?.length ?? 0} produit
                      {(imp.importItems?.length ?? 0) !== 1 ? "s" : ""}
                    </span>
                  </td>
                  <td className="px-6 py-4 align-middle">
                    <span className="text-foreground/80 max-w-[200px] truncate block">
                      {imp.observation || "—"}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right align-middle">
                    <div className="flex items-center justify-end gap-2">
                      {canViewImport && (
                        <Button
                          onClick={() => {
                            navigate(`/imports/confirmed/${imp.id}`);
                          }}
                          variant="ghost"
                          size="sm"
                          disabled={isLoading}
                          className="h-8 w-8 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10"
                        >
                          <span className="sr-only">Voir les détails</span>
                          <Eye className="h-4 w-4" />
                        </Button>
                      )}
                      {canDeleteImport && (
                        <Button
                          onClick={() => {
                            handleOpenDeleteModal(imp);
                          }}
                          variant="ghost"
                          size="sm"
                          disabled={deletingId === imp.id || isLoading}
                          className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        >
                          <span className="sr-only">Supprimer</span>
                          {deletingId === imp.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {hasImports && (
        <div className="mt-6 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {page} sur {totalPages || 1} — {total} entrée
            {total !== 1 ? "s" : ""} au total
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || isLoading}
              onClick={handleLoadPreviousPage}
              className="gap-1"
            >
              <ChevronLeft className="h-4 w-4" />
              Précédent
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={lastPage || isLoading}
              onClick={handleLoadNextPage}
              className="gap-1"
            >
              Suivant
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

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
    </DashboardLayout>
  );
}
