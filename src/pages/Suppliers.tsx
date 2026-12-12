import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { CreateSupplierModal } from "@/components/modals/suppliers/CreateSupplierModal";
import { FilterSuppliersModal } from "@/components/modals/suppliers/FilterSuppliersModal";
import { SupplierDetailsModal } from "@/components/modals/suppliers/SupplierDetailsModal";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { StatusBanner } from "@/components/reusables/status-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSuppliers } from "@/hooks/suppliers/useSuppliers";
import { SupplierModel } from "@/models/Supplier.model";
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Filter,
  Loader2,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  User,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";

export function Suppliers() {
  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canCreateSupplier = permissionSet.has(PermissionName.CREATE_SUPPLIER);
  const canViewSupplier = permissionSet.has(PermissionName.VIEW_SUPPLIER);
  const canDeleteSupplier = permissionSet.has(PermissionName.DELETE_SUPPLIER);
  const {
    suppliers,
    total,
    page,
    pageSize,
    lastPage,
    isLoading,
    error,
    isFiltered,
    isExporting,
    searchInput,
    setSearchInput,
    clearSearch,
    selectedSupplier,
    setSelectedSupplier,
    showCreateModal,
    setShowCreateModal,
    showDeleteModal,
    setShowDeleteModal,
    showDetailsModal,
    setShowDetailsModal,
    filterModal,
    setFilterModal,
    handleConfirmDeleteSupplier,
    deleteError,
    handleOpenDeleteModal,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshSuppliers,
    handleExportExcel,
    handleClearError,
    handleSearchSubmit,
  } = useSuppliers();

  const totalPages = Math.ceil(total / pageSize);
  const hasSuppliers = suppliers.length > 0;

  const navigate = useNavigate();

  return (
    <DashboardLayout>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Management des fournisseurs
          </h1>
          <p className="text-muted-foreground mt-1">
            Gérez les fournisseurs enregistrés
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
            placeholder="Rechercher fournisseurs par nom"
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
            onClick={handleRefreshSuppliers}
            variant="outline"
            disabled={isLoading}
            className="gap-2 border-border h-10 shadow-sm"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            Actualiser
          </Button>
          <Button
            onClick={() => setFilterModal(true)}
            variant="outline"
            disabled={isLoading}
            className="gap-2 border-border h-10 shadow-sm"
          >
            <Filter className="h-4 w-4" />
            Filtres avancés
          </Button>
          {canCreateSupplier && (
            <Button
              onClick={() => setShowCreateModal(true)}
              className="gap-2 h-10 shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Ajouter un fournisseur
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
            Liste filtrée — {total} fournisseur{total !== 1 ? "s" : ""} trouvé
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

      {/* Suppliers Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <table className="w-full caption-bottom text-sm">
          <thead className="[&_tr]:border-b">
            <tr className="border-b border-border/50 bg-muted/30 transition-colors hover:bg-muted/40">
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-primary" />
                  <span className="uppercase text-xs tracking-wider">Nom</span>
                </div>
              </th>
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-primary/70" />
                  <span className="uppercase text-xs tracking-wider">
                    Contact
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
            {isLoading && suppliers.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      Chargement des fournisseurs...
                    </p>
                  </div>
                </td>
              </tr>
            ) : !hasSuppliers ? (
              <tr>
                <td colSpan={3} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <Building2 className="h-8 w-8 text-muted-foreground/40" />
                    <p className="text-sm text-muted-foreground">
                      Aucun fournisseur trouvé
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              suppliers.map((supplier: SupplierModel) => (
                <tr
                  key={supplier.id}
                  className="border-b border-border/50 transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted"
                >
                  <td className="px-6 py-4 align-middle">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold text-sm ring-1 ring-primary/20">
                        <Building2 className="h-4 w-4" />
                      </div>
                      <span className="font-medium text-foreground">
                        {supplier.name}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 align-middle">
                    <div className="flex items-center gap-2 text-foreground/80">
                      <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>{supplier.contact}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right align-middle">
                    <div className="flex items-center justify-end gap-2">
                      {/* View Button */}
                      {canViewSupplier && (
                        <Button
                          onClick={() => {
                            navigate(`/suppliers/${supplier.id}`);
                          }}
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10"
                        >
                          <span className="sr-only">Voir détails</span>
                          <Eye className="h-4 w-4" />
                        </Button>
                      )}

                      {/* Delete Button */}
                      {canDeleteSupplier && (
                        <Button
                          onClick={() => {
                            handleOpenDeleteModal(supplier);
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

      {/* Pagination Controls */}
      {hasSuppliers && (
        <div className="mt-6 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {page} sur {totalPages || 1} — {total} fournisseur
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

      {/* Create Supplier Modal */}
      <CreateSupplierModal
        open={showCreateModal}
        onOpenChange={setShowCreateModal}
      />

      {/* Details/Update Supplier Modal */}
      <SupplierDetailsModal
        open={showDetailsModal}
        onOpenChange={() => setShowDetailsModal(false)}
        supplier={selectedSupplier ?? null}
      />

      {/* Filter Supplier Modal */}
      <FilterSuppliersModal
        open={filterModal}
        onOpenChange={() => setFilterModal(false)}
      />

      {/* Confirm Delete Modal */}
      <ConfirmDeleteModal
        title="Supprimer le fournisseur"
        description="Voulez-vous vraiment supprimer ce fournisseur ? Cette action est irréversible."
        error={deleteError}
        onOpenChange={(open) => {
          setShowDeleteModal(open);
          if (!open) setSelectedSupplier(undefined);
        }}
        onConfirm={handleConfirmDeleteSupplier}
        open={showDeleteModal}
      />
    </DashboardLayout>
  );
}
