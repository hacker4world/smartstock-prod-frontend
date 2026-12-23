import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ConfirmActionModal } from "@/components/reusables/ConfirmActionModal";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { StatusBanner } from "@/components/reusables/status-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { usePendingAccounts } from "@/hooks/pending-accounts/usePendingAccounts";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";
import { Account } from "@/models/Account.model";
import {
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Filter,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  User,
  UserPlus,
  UserRoundPen,
  X,
} from "lucide-react";

export const PendingAccounts = () => {
  const {
    accounts,
    total,
    page,
    pageSize,
    lastPage,
    isLoading,
    error,
    isFiltered,
    searchInput,
    setSearchInput,
    searchQuery,
    handleClearSearch,
    handleResetFilters,
    selectedAccount,
    setSelectedAccount,
    showDeleteModal,
    setShowDeleteModal,
    showConfirmModal,
    setShowConfirmModal,
    handleConfirmDeleteAccount,
    deleteError,
    handleOpenDeleteModal,
    handleConfirmAccountModal,
    handleOpenConfirmModal,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshAccounts,
    handleSearchSubmit,
    confirmingId,
  } = usePendingAccounts();

  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canConfirmAccount = permissionSet.has(
    PermissionName.CONFIRM_PENDING_ACCOUNT,
  );
  const canDeleteAccount = permissionSet.has(
    PermissionName.DELETE_PENDING_ACCOUNT,
  );

  const totalPages = Math.ceil(total / pageSize) || 1;
  const hasAccounts = accounts.length > 0;

  const trimmedSearch = (searchQuery ?? "").trim();
  const hasActiveSearchOrFilters = isFiltered || trimmedSearch !== "";

  return (
    <DashboardLayout>
      {/* ── Page header ─────────────────────────────────── */}
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
            <UserPlus className="h-6 w-6" />
          </div>
          <div>
            <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Comptes / Gestion
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Comptes en attente
            </h1>
            <p className="mt-1 max-w-2xl text-muted-foreground">
              Gérez les comptes en attente de validation, confirmez-les ou
              supprimez les demandes indésirables.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={handleRefreshAccounts}
            variant="outline"
            disabled={isLoading}
            className="h-10 gap-2 border-border shadow-sm"
          >
            <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
            Actualiser
          </Button>
        </div>
      </div>

      {/* ── Search toolbar ──────────────────────────────── */}
      <div className="mb-6 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative w-full sm:max-w-md sm:flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Rechercher un compte en attente par nom"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleSearchSubmit();
                  }
                }}
                disabled={isLoading}
                className="h-10 border-input bg-background pl-9 pr-9 shadow-sm focus-visible:ring-1"
              />
              {isLoading ? (
                <Loader2 className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
              ) : searchInput ? (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Effacer la recherche"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
            <Button
              variant="outline"
              onClick={handleSearchSubmit}
              disabled={isLoading}
              className="h-10 gap-2 border-border shadow-sm"
            >
              <Search className="h-4 w-4" />
              Rechercher
            </Button>
          </div>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="mb-6">
          <StatusBanner
            variant="danger"
            title="Erreur"
            description={error}
            className="relative mb-4"
          />
        </div>
      )}

      {/* Filtered List Indicator + Active filter chip */}
      {hasActiveSearchOrFilters && (
        <div className="mb-6 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-sm text-primary">
              <Filter className="h-4 w-4" />
              <span className="font-medium">Liste filtrée</span>
              <span className="text-foreground/70">
                — {total} compte{total !== 1 ? "s" : ""} trouvé
                {total !== 1 ? "s" : ""}
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              className="h-8 gap-1.5 self-start text-xs text-primary hover:bg-primary/10 sm:self-auto"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Réinitialiser
            </Button>
          </div>

          {trimmedSearch && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-background py-1 pl-2.5 pr-1 text-xs font-medium text-foreground shadow-sm">
                <span className="text-muted-foreground">Nom :</span>
                {trimmedSearch}
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Retirer le filtre Nom"
                  className="rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            </div>
          )}
        </div>
      )}

      {/* ── Pending Accounts Table ──────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        {isLoading && accounts.length > 0 && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/60 backdrop-blur-[1px]">
            <div className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-medium text-muted-foreground shadow-sm">
              <Loader2 className="h-4 w-4 animate-spin" />
              Mise à jour...
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full caption-bottom text-sm">
            <thead className="[&_tr]:border-b">
              <tr className="border-b border-border/50 bg-muted/30 transition-colors hover:bg-muted/40">
                <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-primary" />
                    <span className="text-xs uppercase tracking-wider">
                      Compte
                    </span>
                  </div>
                </th>
                <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <UserRoundPen className="h-4 w-4 text-primary/70" />
                    <span className="text-xs uppercase tracking-wider">
                      Nom d'utilisateur
                    </span>
                  </div>
                </th>
                <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-primary/70" />
                    <span className="text-xs uppercase tracking-wider">
                      Statut
                    </span>
                  </div>
                </th>
                <th className="h-12 px-6 text-right align-middle font-medium text-muted-foreground">
                  <span className="text-xs uppercase tracking-wider">
                    Actions
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="[&_tr:last-child]:border-0">
              {isLoading && accounts.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">
                        Chargement des comptes en attente...
                      </p>
                    </div>
                  </td>
                </tr>
              ) : !hasAccounts ? (
                <tr>
                  <td colSpan={4} className="px-6 py-14 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                        <UserPlus className="h-6 w-6" />
                      </div>
                      <p className="text-sm font-medium text-foreground">
                        Aucun compte en attente trouvé
                      </p>
                      <p className="max-w-sm text-xs text-muted-foreground">
                        {hasActiveSearchOrFilters
                          ? "Aucun compte en attente ne correspond à votre recherche actuelle."
                          : "Aucun compte en attente de validation pour le moment."}
                      </p>
                      {hasActiveSearchOrFilters && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleResetFilters}
                          className="mt-2 gap-2"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Réinitialiser les filtres
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                accounts.map((account: Account) => {
                  const initials =
                    `${account.firstname?.charAt(0) ?? ""}${account.lastname?.charAt(0) ?? ""}`.toUpperCase();
                  return (
                    <tr
                      key={account.id}
                      className="border-b border-border/50 transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted"
                    >
                      <td className="px-6 py-4 align-middle">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary ring-1 ring-primary/20">
                            {initials || <User className="h-4 w-4" />}
                          </div>
                          <div className="min-w-0">
                            <span className="block truncate font-medium text-foreground">
                              {account.firstname} {account.lastname}
                            </span>
                            <p className="truncate text-xs text-muted-foreground">
                              Compte #{account.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4 align-middle">
                        <span className="text-foreground/80">
                          @{account.username}
                        </span>
                      </td>

                      <td className="px-6 py-4 align-middle">
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-700 whitespace-nowrap dark:border-amber-800 dark:bg-amber-900/30 dark:text-amber-400">
                          <Clock className="h-3.5 w-3.5" />
                          En attente
                        </span>
                      </td>

                      <td className="px-6 py-4 text-right align-middle">
                        <div className="flex items-center justify-end gap-1">
                          {canConfirmAccount && (
                            <Button
                              onClick={() => handleOpenConfirmModal(account)}
                              variant="ghost"
                              size="sm"
                              disabled={confirmingId === account.id || isLoading}
                              title="Confirmer le compte"
                              className="h-8 w-8 p-0 text-muted-foreground hover:bg-primary/10 hover:text-primary"
                            >
                              <span className="sr-only">Confirmer</span>
                              {confirmingId === account.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <ClipboardCheck className="h-4 w-4" />
                              )}
                            </Button>
                          )}
                          {canDeleteAccount && (
                            <Button
                              onClick={() => {
                                handleOpenDeleteModal(account);
                              }}
                              variant="ghost"
                              size="sm"
                              title="Supprimer le compte"
                              className="h-8 w-8 p-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            >
                              <span className="sr-only">Supprimer</span>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Pagination Controls ─────────────────────────── */}
      {hasAccounts && (
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Page {page} sur {totalPages} — {total} compte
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

      {/* Confirm Action Modal */}
      <ConfirmActionModal
        title="Confirmer le compte"
        description={`Voulez-vous vraiment confirmer le compte de ${selectedAccount?.firstname} ${selectedAccount?.lastname} ?`}
        onOpenChange={setShowConfirmModal}
        onConfirm={handleConfirmAccountModal}
        open={showConfirmModal}
      />

      {/* Confirm Delete Modal */}
      <ConfirmDeleteModal
        title="Supprimer le compte"
        description="Voulez-vous vraiment supprimer ce compte en attente ? Cette action est irréversible."
        error={deleteError}
        onOpenChange={(open) => {
          setShowDeleteModal(open);
          if (!open) setSelectedAccount(undefined);
        }}
        onConfirm={handleConfirmDeleteAccount}
        open={showDeleteModal}
      />
    </DashboardLayout>
  );
};
