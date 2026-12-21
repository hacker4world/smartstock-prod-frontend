import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ConfirmActionModal } from "@/components/reusables/ConfirmActionModal";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { StatusBanner } from "@/components/reusables/status-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePendingAccounts } from "@/hooks/pending-accounts/usePendingAccounts";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";
import { Account } from "@/models/Account.model";
import {
  Badge,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  User,
  UserRoundPen,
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
    clearSearch,
    selectedAccount,
    setSelectedAccount,
    showDeleteModal,
    setShowDeleteModal,
    showConfirmModal,
    setShowConfirmModal,
    filterModal,
    setFilterModal,
    handleConfirmDeleteAccount,
    deleteError,
    handleOpenDeleteModal,
    handleConfirmAccountModal,
    handleOpenConfirmModal,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshAccounts,
    handleSearchSubmit,
    handleConfirmAccount,
    confirmingId,
  } = usePendingAccounts();

  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canConfirmAccount = permissionSet.has(PermissionName.CONFIRM_PENDING_ACCOUNT);
  const canDeleteAccount = permissionSet.has(PermissionName.DELETE_PENDING_ACCOUNT);

  const totalPages = Math.ceil(total / pageSize);
  const hasAccounts = accounts.length > 0;

  return (
    <DashboardLayout>
      <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Management des comptes en attente
          </h1>
          <p className="mt-1 text-sm text-muted-foreground sm:text-base">
            Gérez les comptes en attente de validation
          </p>
        </div>
      </div>

      {/* Search & Actions Bar */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:mb-8 sm:flex-row sm:items-center">
        <div className="relative w-full flex-1 sm:max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher comptes par nom"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleSearchSubmit();
              }
            }}
            className="h-10 border-input bg-background pl-10 shadow-sm focus-visible:ring-1"
          />
          {isLoading && (
            <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={handleRefreshAccounts}
            variant="outline"
            disabled={isLoading}
            className="h-10 flex-1 gap-2 border-border shadow-sm sm:flex-initial"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            Actualiser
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
            Liste filtrée — {total} compte{total !== 1 ? "s" : ""} trouvé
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

      {/* Accounts Cards (Mobile & Tablet) */}
      <div className="block lg:hidden">
        {isLoading && accounts.length === 0 ? (
          <div className="rounded-xl border border-border bg-card px-6 py-12 text-center shadow-sm">
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Chargement des comptes en attente...
              </p>
            </div>
          </div>
        ) : !hasAccounts ? (
          <div className="rounded-xl border border-border bg-card px-6 py-12 text-center shadow-sm">
            <div className="flex flex-col items-center gap-3">
              <Badge className="h-8 w-8 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">
                Aucun compte en attente trouvé
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {accounts.map((account: Account) => {
              const initials =
                `${account.firstname?.charAt(0) ?? ""}${account.lastname?.charAt(0) ?? ""}`.toUpperCase();
              return (
                <div
                  key={account.id}
                  className="flex flex-col justify-between gap-3.5 rounded-2xl border border-border/80 bg-card p-4 shadow-sm transition-all hover:border-border hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary ring-1 ring-primary/20">
                        {initials || <User className="h-5 w-5" />}
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-semibold leading-tight text-foreground">
                          {account.firstname} {account.lastname}
                        </h3>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          @{account.username}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex shrink-0 items-center rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                      En attente
                    </span>
                  </div>

                  {(canConfirmAccount || canDeleteAccount) && (
                    <div className="flex items-center gap-2 border-t border-border/50 pt-3">
                      {canConfirmAccount && (
                        <Button
                          onClick={() => handleOpenConfirmModal(account)}
                          variant="outline"
                          size="sm"
                          disabled={confirmingId === account.id || isLoading}
                          className="h-9 flex-1 gap-1.5 border-primary/25 bg-primary/5 font-medium text-primary hover:bg-primary/15 hover:text-primary"
                        >
                          {confirmingId === account.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <ClipboardCheck className="h-4 w-4" />
                          )}
                          Confirmer
                        </Button>
                      )}
                      {canDeleteAccount && (
                        <Button
                          onClick={() => {
                            handleOpenDeleteModal(account);
                          }}
                          variant="outline"
                          size="sm"
                          className="h-9 flex-1 gap-1.5 border-destructive/25 bg-destructive/5 font-medium text-destructive hover:bg-destructive/15 hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                          Supprimer
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Accounts Table (Desktop) */}
      <div className="hidden overflow-hidden rounded-xl border border-border bg-card shadow-sm lg:block">
        <table className="w-full caption-bottom text-sm">
          <thead className="[&_tr]:border-b">
            <tr className="border-b border-border/50 bg-muted/30 transition-colors hover:bg-muted/40">
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-primary" />
                  <span className="uppercase text-xs tracking-wider">
                    Prénom
                  </span>
                </div>
              </th>
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-primary/70" />
                  <span className="uppercase text-xs tracking-wider">Nom</span>
                </div>
              </th>
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <UserRoundPen className="h-4 w-4 text-primary" />
                  <span className="uppercase text-xs tracking-wider">
                    Nom Utilisateur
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
            {isLoading && accounts.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center">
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
                <td colSpan={5} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <Badge className="h-8 w-8 text-muted-foreground/40" />
                    <p className="text-sm text-muted-foreground">
                      Aucun compte en attente trouvé
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              accounts.map((account: Account) => (
                <tr
                  key={account.id}
                  className="border-b border-border/50 transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted"
                >
                  <td className="px-6 py-4 align-middle">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold text-sm ring-1 ring-primary/20">
                        <User className="h-4 w-4" />
                      </div>
                      <span className="font-medium text-foreground">
                        {account.firstname}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 align-middle">
                    <span className="text-foreground/80">
                      {account.lastname}
                    </span>
                  </td>
                  <td className="px-6 py-4 align-middle">
                    <span className="text-foreground/80">
                      {account.username}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right align-middle">
                    <div className="flex items-center justify-end gap-2">
                      {canConfirmAccount && (
                        <Button
                          onClick={() => handleOpenConfirmModal(account)}
                          variant="ghost"
                          size="sm"
                          disabled={confirmingId === account.id || isLoading}
                          className="h-8 w-8 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10"
                        >
                          <span className="sr-only">Confirmer</span>
                          {confirmingId === account.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <ClipboardCheck className="h-4 w-4" />
                          )}
                        </Button>
                      )}
                      {/* Delete Button */}
                      {canDeleteAccount && (
                        <Button
                          onClick={() => {
                            handleOpenDeleteModal(account);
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
      {hasAccounts && (
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Page {page} sur {totalPages || 1} — {total} compte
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
