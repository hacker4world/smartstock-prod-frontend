// src/pages/PendingRequests.tsx
import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { StatusBanner } from "@/components/reusables/status-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { RequestDetailsModal } from "@/components/modals/requests/RequestDetailsModal";
import { FilterPendingRequestsModal } from "@/components/modals/requests/FilterPendingRequestsModal";
import { usePendingRequests } from "@/hooks/pending-requests/usePendingRequests";
import { ProductRequestEntity } from "@/models/request.model";
import {
  Calendar,
  Filter,
  HardHat,
  Loader2,
  MessageSquare,
  Package,
  Search,
  Trash2,
  Eye,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Plus,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";

export function PendingRequests() {
  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canCreateRequest = permissionSet.has(
    PermissionName.ACCESS_REQUESTS_PAGE,
  );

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
    selectedRequest,
    setSelectedRequest,
    deleteError,
    handleOpenDeleteModal,
    showDeleteModal,
    setShowDeleteModal,
    deletingId,
    handleConfirmDelete,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshRequests,
    handleClearFilters,
  } = usePendingRequests();

  // ── Modals state ─────────────────────────────────
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedRequestForDetails, setSelectedRequestForDetails] = useState<
    ProductRequestEntity | undefined
  >();

  const [showFilterModal, setShowFilterModal] = useState(false);

  const hasRequests = requests.length > 0;

  const navigate = useNavigate();

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Management des demandes d'articles en attente
          </h1>
          <p className="text-muted-foreground mt-1">
            Gérez votre base de données des demandes articles en attentes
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
          {canCreateRequest && (
            <Button
              onClick={() =>
                navigate("/article-requests/pending-requests/create")
              }
              className="gap-2 h-10 shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Nouvelle demande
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
                  <div className="flex flex-col items-center gap-3">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      Chargement des demandes...
                    </p>
                  </div>
                </td>
              </tr>
            ) : !hasRequests ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <HardHat className="h-8 w-8 text-muted-foreground/40" />
                    <p className="text-sm text-muted-foreground">
                      Aucune demande en attente trouvée
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              requests.map((req) => (
                <tr
                  key={req.id}
                  className="border-b border-border/50 transition-colors hover:bg-muted/50"
                >
                  <td className="px-6 py-4 align-middle">
                    <span className="font-medium text-foreground">
                      {req.constructionSite?.name || req.constructionSiteName || "—"}
                    </span>
                  </td>
                  <td className="px-6 py-4 align-middle">
                    <span className="text-foreground/80">
                      {req.date
                        ? new Date(req.date).toLocaleDateString("fr-FR")
                        : "—"}
                    </span>
                  </td>
                  <td className="px-6 py-4 align-middle">
                    <span className="text-foreground/80">
                      {req.requestItems?.length ?? 0} produit
                      {(req.requestItems?.length ?? 0) !== 1 ? "s" : ""}
                    </span>
                  </td>
                  <td className="px-6 py-4 align-middle">
                    <span className="text-foreground/80 max-w-[200px] truncate block">
                      {req.observation || "—"}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right align-middle">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10"
                        onClick={() => {
                          navigate(
                            `/article-requests/pending-requests/${req.id}`,
                          );
                        }}
                      >
                        <span className="sr-only">Voir les détails</span>
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={deletingId === req.id || isLoading}
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        onClick={() => {
                          handleOpenDeleteModal(req);
                        }}
                      >
                        <span className="sr-only">Supprimer</span>
                        {deletingId === req.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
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

      {/* ── Modals ───────────────────────────────────── */}
      <ConfirmDeleteModal
        title="Supprimer la demande"
        description="Voulez-vous vraiment supprimer cette demande ? Cette action est irréversible."
        error={deleteError}
        onOpenChange={(open) => {
          setShowDeleteModal(open);
          if (!open) setSelectedRequest(undefined);
        }}
        onConfirm={handleConfirmDelete}
        open={showDeleteModal}
      />

      {selectedRequestForDetails && (
        <RequestDetailsModal
          open={showDetailsModal}
          onOpenChange={setShowDetailsModal}
          requestData={selectedRequestForDetails}
        />
      )}

      <FilterPendingRequestsModal
        open={showFilterModal}
        onOpenChange={setShowFilterModal}
      />
    </DashboardLayout>
  );
}
