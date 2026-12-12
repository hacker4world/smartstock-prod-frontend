import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { CreateWarehouseModal } from "@/components/modals/warehouses/CreateWarehouseModal";
import { WarehouseDetailsModal } from "@/components/modals/warehouses/WarehouseDetailsModal";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { StatusBanner } from "@/components/reusables/status-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useWarehouses } from "@/hooks/warehouses/useWarehouses";
import { WarehouseModel } from "@/models/Warehouse.model";
import {
  Download,
  Eye,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Warehouse,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";

export function Warehouses() {
  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canCreateWarehouse = permissionSet.has(PermissionName.CREATE_WAREHOUSE);
  const canViewWarehouse = permissionSet.has(PermissionName.VIEW_WAREHOUSE);
  const canDeleteWarehouse = permissionSet.has(PermissionName.DELETE_WAREHOUSE);

  const {
    warehouses,
    total,
    isLoading,
    error,
    isFiltered,
    isExporting,
    searchInput,
    setSearchInput,
    clearSearch,
    selectedWarehouse,
    setSelectedWarehouse,
    showCreateModal,
    setShowCreateModal,
    showDeleteModal,
    setShowDeleteModal,
    showDetailsModal,
    setShowDetailsModal,
    handleConfirmDeleteWarehouse,
    deleteError,
    handleOpenDeleteModal,
    handleSearchSubmit,
    refreshWarehouses,
    handleExportExcel,
  } = useWarehouses();

  const hasWarehouses = warehouses.length > 0;

  const navigate = useNavigate();

  return (
    <DashboardLayout>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Management des dépôts
          </h1>
          <p className="text-muted-foreground mt-1">
            Gérez les dépôts enregistrés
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
            placeholder="Rechercher dépôts par nom"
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
            onClick={refreshWarehouses}
            variant="outline"
            disabled={isLoading}
            className="gap-2 border-border h-10 shadow-sm"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            Actualiser
          </Button>
          {canCreateWarehouse && (
            <Button
              onClick={() => setShowCreateModal(true)}
              className="gap-2 h-10 shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Ajouter un dépôt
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
            Liste filtrée — {total} dépôt{total !== 1 ? "s" : ""} trouvé
            {total !== 1 ? "s" : ""}
          </p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearchInput("");
              clearSearch();
            }}
            className="h-8 text-xs"
          >
            Réinitialiser
          </Button>
        </div>
      )}

      {/* Warehouses Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <table className="w-full caption-bottom text-sm">
          <thead className="[&_tr]:border-b">
            <tr className="border-b border-border/50 bg-muted/30 transition-colors hover:bg-muted/40">
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Warehouse className="h-4 w-4 text-primary" />
                  <span className="uppercase text-xs tracking-wider">Nom</span>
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
            {isLoading && warehouses.length === 0 ? (
              <tr>
                <td colSpan={2} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      Chargement des dépôts...
                    </p>
                  </div>
                </td>
              </tr>
            ) : !hasWarehouses ? (
              <tr>
                <td colSpan={2} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <Warehouse className="h-8 w-8 text-muted-foreground/40" />
                    <p className="text-sm text-muted-foreground">
                      Aucun dépôt trouvé
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              warehouses.map((warehouse: WarehouseModel) => (
                <tr
                  key={warehouse.id}
                  className="border-b border-border/50 transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted"
                >
                  <td className="px-6 py-4 align-middle">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold text-sm ring-1 ring-primary/20">
                        <Warehouse className="h-4 w-4" />
                      </div>
                      <span className="font-medium text-foreground">
                        {warehouse.name}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right align-middle">
                    <div className="flex items-center justify-end gap-2">
                      {/* View Button */}
                      {canViewWarehouse && (
                        <Button
                          onClick={() =>
                            navigate(`/config/warehouses/${warehouse.id}`)
                          }
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10"
                        >
                          <span className="sr-only">Voir détails</span>
                          <Eye className="h-4 w-4" />
                        </Button>
                      )}

                      {/* Delete Button */}
                      {canDeleteWarehouse && (
                        <Button
                          onClick={() => {
                            handleOpenDeleteModal(warehouse);
                          }}
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        >
                          <span className="sr-only">Supprimer</span>
                          <Trash2 className="h-4 w-4" />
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

      {/* Create Warehouse Modal */}
      <CreateWarehouseModal
        open={showCreateModal}
        onOpenChange={setShowCreateModal}
      />

      {/* Confirm Delete Modal */}
      <ConfirmDeleteModal
        title="Supprimer le dépôt"
        description="Voulez-vous vraiment supprimer ce dépôt ? Cette action est irréversible."
        error={deleteError}
        onOpenChange={(open) => {
          setShowDeleteModal(open);
          if (!open) setSelectedWarehouse(undefined);
        }}
        onConfirm={handleConfirmDeleteWarehouse}
        open={showDeleteModal}
      />
    </DashboardLayout>
  );
}
