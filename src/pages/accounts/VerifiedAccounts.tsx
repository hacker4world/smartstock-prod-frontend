import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { FilterVerifiedAccountsModal } from "@/components/modals/verified-accounts/FilterVerifiedAccountsModal";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { StatusBanner } from "@/components/reusables/status-banner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMemo } from "react";
import { useVerifiedAccounts } from "@/hooks/verified-accounts/useVerifiedAccounts";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";
import { Account } from "@/models/Account.model";
import {
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Eye,
  Filter,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  User,
  UserRoundPen,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

export const VerifiedAccounts = () => {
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
    handleSearchSubmit,
    selectedAccount,
    setSelectedAccount,
    showDeleteModal,
    setShowDeleteModal,
    showDetailsModal,
    setShowDetailsModal,
    filterModal,
    setFilterModal,
    handleConfirmDeleteAccount,
    deleteError,
    handleOpenDeleteModal,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshAccounts,
  } = useVerifiedAccounts();

  const navigate = useNavigate();

  const permissions = useAuthStore((state) => state.permissions);
  const currentAccount = useAuthStore((state) => state.account);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canViewAccount = permissionSet.has(PermissionName.VIEW_CONFIRMED_ACCOUNT);
  const canDeleteAccount = permissionSet.has(PermissionName.DELETE_CONFIRMED_ACCOUNT);

  const totalPages = Math.ceil(total / pageSize);
  const hasAccounts = accounts.length > 0;
  const orderedAccounts = useMemo(() => {
    if (!currentAccount?.id) return accounts;
    const ownIndex = accounts.findIndex((a) => a.id === currentAccount.id);
    if (ownIndex <= 0) return accounts;
    return [
      accounts[ownIndex],
      ...accounts.slice(0, ownIndex),
      ...accounts.slice(ownIndex + 1),
    ];
  }, [accounts, currentAccount?.id]);
  return (
    <DashboardLayout>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Management des comptes
          </h1>
          <p className="text-muted-foreground mt-1">
            Gérez les comptes utilisant l'application
          </p>
        </div>
      </div>

      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher comptes par nom ou prénom"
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
            onClick={handleRefreshAccounts}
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
            className="gap-2 border-border h-10 shadow-sm"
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

      {/* Accounts Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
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
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="h-4 w-4 text-primary" />
                  <span className="uppercase text-xs tracking-wider">Role</span>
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
                      Chargement des comptes...
                    </p>
                  </div>
                </td>
              </tr>
            ) : !hasAccounts ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <User className="h-8 w-8 text-muted-foreground/40" />
                    <p className="text-sm text-muted-foreground">
                      Aucun compte trouvé
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              orderedAccounts.map((account: Account) => (
                <tr
                  key={account.id}
                  className="border-b border-border/50 transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted"
                >
                  <td className="px-6 py-4 align-middle">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold text-sm ring-1 ring-primary/20">
                        <User />
                      </div>
                      <span className="font-medium text-foreground">
                        {account.firstname}
                      </span>
                      {currentAccount?.id === account.id && (
                        <Badge variant="secondary" className="text-xs">
                          Votre compte
                        </Badge>
                      )}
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
                  <td className="px-6 py-4 align-middle">
                    <span className="text-foreground/80">
                      {account.role?.name ?? "-"}
                    </span>
                  </td>

                  <td className="px-6 py-4 text-right align-middle">
                    {/* No actions on your own account row. */}
                    {currentAccount?.id !== account.id && (
                      <div className="flex items-center justify-end gap-2">
                        {/* View Button */}
                        {canViewAccount && (
                          <Button
                            onClick={() => {
                              navigate(
                                `/account-management/confirmed/${account.id}`,
                              );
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
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {hasAccounts && (
        <div className="mt-6 flex items-center justify-between">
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

      <ConfirmDeleteModal
        title="Supprimer compte"
        description="Voulez vous vraiment supprimer ce compte ?"
        error={deleteError}
        onOpenChange={(open) => {
          setShowDeleteModal(open);
          if (!open) setSelectedAccount(undefined);
        }}
        onConfirm={handleConfirmDeleteAccount}
        open={showDeleteModal}
      />

      <FilterVerifiedAccountsModal
        open={filterModal}
        onOpenChange={() => setFilterModal(false)}
      />
    </DashboardLayout>
  );
};
