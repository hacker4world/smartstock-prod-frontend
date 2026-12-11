import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { CreateImportModal } from "@/components/modals/imports/CreateImportModal";
import { FilterPendingImportsModal } from "@/components/modals/imports/FilterPendingImportsModal"; // ← NEW
import { ImportDetailsModal } from "@/components/modals/imports/ImportDetailsModal";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { StatusBanner } from "@/components/reusables/status-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePendingImports } from "@/hooks/pending-imports/usePendingImports";
import { ImportResponse } from "@/models/import-export.dtos";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";
import {
  Box,
  Calendar,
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
  Plus,
  Eye,
  RefreshCw,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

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
    showCreateModal,
    setShowCreateModal,
    showDetailsModal,
    setShowDetailsModal,
    selectedImportForDetails,
    setSelectedImportForDetails,
    showFilterModal, // ← NEW
    setShowFilterModal, // ← NEW
    handleClearFilters,
  } = usePendingImports();

  const totalPages = Math.ceil(total / pageSize);
  const hasImports = imports.length > 0;

  const navigate = useNavigate();

  return (
    <DashboardLayout>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Management des entrées en attentes
          </h1>
          <p className="text-muted-foreground mt-1">
            Gérez les entrées en attentes enregistrés
          </p>
        </div>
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
            onClick={() => setShowFilterModal(true)} // ← WIRED
          >
            <Filter className="h-4 w-4" />
            Filtres avancés
          </Button>
          {canCreateImport && (
            <Button
              onClick={() => setShowCreateModal(true)}
              className="gap-2 h-10 shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Ajouter Entrée
            </Button>
          )}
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
                      Chargement des entrées en attente...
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
                      Aucun entrée en attente trouvé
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
                    <span className="text-foreground/80 max-w-[200px] truncate block">
                      {imp.observation || "—"}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right align-middle">
                    <div className="flex items-center justify-end gap-2">
                      {canViewImport && (
                        <Button
                          onClick={() => {
                            navigate(`/imports/pending/${imp.id}`);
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
        description="Voulez-vous vraiment supprimer cette entrée en attente ? Cette action est irréversible."
        error={deleteError}
        onOpenChange={(open) => {
          setShowDeleteModal(open);
          if (!open) setSelectedImport(undefined);
        }}
        onConfirm={handleConfirmDeleteImport}
        open={showDeleteModal}
      />

      <CreateImportModal
        open={showCreateModal}
        onOpenChange={() => setShowCreateModal(false)}
      />

      {/* ── NEW: Filter Pending Imports Modal ────── */}
      <FilterPendingImportsModal
        open={showFilterModal}
        onOpenChange={setShowFilterModal}
      />
    </DashboardLayout>
  );
}
