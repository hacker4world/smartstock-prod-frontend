import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { StatusBanner } from "@/components/reusables/status-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  EXPORT_TYPE_BADGE_CLASSES,
  EXPORT_TYPE_ICONS,
  EXPORT_TYPE_LABELS,
  ExportEntity,
} from "@/models/export.model";
import { usePendingExports } from "@/hooks/pending-exports/usePendingExports";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";
import {
  ArrowUpDown,
  Calendar,
  Filter,
  Loader2,
  MessageSquare,
  Package,
  Plus,
  Search,
  Trash2,
  User,
  Eye,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { CreateExportModal } from "@/components/modals/exports/CreateExportModal";
import { Badge } from "@/components/ui/badge";
import { ExportDetailsModal } from "@/components/modals/exports/ExportDetailsModal";
import { FilterPendingExportsModal } from "@/components/modals/exports/FilterPendingExportsModal";
import { useNavigate } from "react-router-dom";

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
    setSearchInput,
    handleSearchSubmit,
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
    showCreateModal,
    setShowCreateModal,
    showDetailsModal,
    setShowDetailsModal,
    selectedExportForDetails,
    setSelectedExportForDetails,
    showFilterModal,
    setShowFilterModal,
    handleClearFilters,
  } = usePendingExports();

  const hasExports = exports.length > 0;

  const navigate = useNavigate();

  return (
    <DashboardLayout>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Management des sorties en attentes
          </h1>
          <p className="text-muted-foreground mt-1">
            Gérez les sorties en attentes enregistrées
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
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="gap-2 border-border h-10 shadow-sm"
            onClick={handleRefreshExports}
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
          {canCreateExport && (
            <Button
              className="gap-2 h-10 shadow-sm"
              onClick={() => setShowCreateModal(true)}
            >
              <Plus className="h-4 w-4" />
              Ajouter Sortie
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
            Liste filtrée — {total} sortie
            {total !== 1 ? "s" : ""} trouvée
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

      {/* Exports Table */}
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
                  <ArrowUpDown className="h-4 w-4 text-primary/70" />
                  <span className="uppercase text-xs tracking-wider">
                    Type sortie
                  </span>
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
            {isLoading && exports.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      Chargement des sorties en attente...
                    </p>
                  </div>
                </td>
              </tr>
            ) : !hasExports ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <Package className="h-8 w-8 text-muted-foreground/40" />
                    <p className="text-sm text-muted-foreground">
                      Aucune sortie en attente trouvée
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              exports.map((exp: ExportEntity) => (
                <tr
                  key={exp.id}
                  className="border-b border-border/50 transition-colors hover:bg-muted/50"
                >
                  <td className="px-6 py-4 align-middle">
                    <span className="font-medium text-foreground">
                      {exp.account
                        ? `${exp.account.firstname} ${exp.account.lastname}`
                        : "—"}
                    </span>
                  </td>
                  <td className="px-6 py-4 align-middle">
                    <span className="text-foreground/80">
                      {exp.date
                        ? new Date(exp.date).toLocaleDateString("fr-FR")
                        : "—"}
                    </span>
                  </td>
                  <td className="px-6 py-4 align-middle">
                    {exp.exportType ? (
                      (() => {
                        const Icon = EXPORT_TYPE_ICONS[exp.exportType];
                        return (
                          <Badge
                            variant="outline"
                            className={`inline-flex items-center font-medium ${EXPORT_TYPE_BADGE_CLASSES[exp.exportType]}`}
                          >
                            <Icon className="h-4 w-4" />
                            {EXPORT_TYPE_LABELS[exp.exportType]}
                          </Badge>
                        );
                      })()
                    ) : (
                      <span className="text-foreground/80">—</span>
                    )}
                  </td>
                  <td className="px-6 py-4 align-middle">
                    <span className="text-foreground/80">
                      {exp.exportItems?.length ?? 0} produit
                      {(exp.exportItems?.length ?? 0) !== 1 ? "s" : ""}
                    </span>
                  </td>
                  <td className="px-6 py-4 align-middle">
                    <span className="text-foreground/80 max-w-[200px] truncate block">
                      {exp.observation || "—"}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right align-middle">
                    <div className="flex items-center justify-end gap-2">
                      {canViewExport && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10"
                          onClick={() => navigate(`/exports/pending/${exp.id}`)}
                        >
                          <span className="sr-only">Voir les détails</span>
                          <Eye className="h-4 w-4" />
                        </Button>
                      )}
                      {canDeleteExport && (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={deletingId === exp.id || isLoading}
                          className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          onClick={() => {
                            handleOpenDeleteModal(exp);
                          }}
                        >
                          <span className="sr-only">Supprimer</span>
                          {deletingId === exp.id ? (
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
      {hasExports && (
        <div className="mt-6 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {page} sur {Math.ceil(total / pageSize) || 1} — {total} sortie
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

      <CreateExportModal
        open={showCreateModal}
        onOpenChange={setShowCreateModal}
      />

      <FilterPendingExportsModal
        open={showFilterModal}
        onOpenChange={setShowFilterModal}
      />
    </DashboardLayout>
  );
}
