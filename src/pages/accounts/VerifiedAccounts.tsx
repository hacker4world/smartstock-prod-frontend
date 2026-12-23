import { useMemo } from "react";
import { Link } from "react-router-dom";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { FilterVerifiedAccountsModal } from "@/components/modals/verified-accounts/FilterVerifiedAccountsModal";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { StatusBanner } from "@/components/reusables/status-banner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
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
  RotateCcw,
  Search,
  Trash2,
  User,
  UserRoundPen,
  UsersRound,
  X,
} from "lucide-react";

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const parsed = parseISO(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return format(parsed, "dd MMMM yyyy", { locale: fr });
}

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
    searchQuery,
    handleSearchSubmit,
    handleClearSearch,
    handleResetFilters,
    firstnameFilter,
    lastnameFilter,
    usernameFilter,
    roleFilter,
    filterLabels,
    advancedFilterCount,
    handleRemoveFilter,
    selectedAccount,
    setSelectedAccount,
    showDeleteModal,
    setShowDeleteModal,
    filterModal,
    setFilterModal,
    handleConfirmDeleteAccount,
    deleteError,
    handleOpenDeleteModal,
    handleLoadNextPage,
    handleLoadPreviousPage,
    handleRefreshAccounts,
  } = useVerifiedAccounts();

  const permissions = useAuthStore((state) => state.permissions);
  const currentAccount = useAuthStore((state) => state.account);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canViewAccount = permissionSet.has(PermissionName.VIEW_CONFIRMED_ACCOUNT);
  const canDeleteAccount = permissionSet.has(
    PermissionName.DELETE_CONFIRMED_ACCOUNT,
  );

  const totalPages = pageSize > 0 ? Math.ceil(total / pageSize) : 1;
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

  // Active filter chips (search + advanced filters)
  const activeFilterChips: {
    key: string;
    label: string;
    value: string;
    onRemove: () => void;
  }[] = [];

  const trimmedSearch = (searchQuery ?? "").trim();

  if (trimmedSearch) {
    activeFilterChips.push({
      key: "search",
      label: "Nom",
      value: trimmedSearch,
      onRemove: handleClearSearch,
    });
  }
  if (firstnameFilter.trim()) {
    activeFilterChips.push({
      key: "firstname",
      label: "Prénom",
      value: firstnameFilter.trim(),
      onRemove: () => handleRemoveFilter("firstname"),
    });
  }
  if (lastnameFilter.trim()) {
    activeFilterChips.push({
      key: "lastname",
      label: "Nom",
      value: lastnameFilter.trim(),
      onRemove: () => handleRemoveFilter("lastname"),
    });
  }
  if (usernameFilter.trim()) {
    activeFilterChips.push({
      key: "username",
      label: "Nom d'utilisateur",
      value: usernameFilter.trim(),
      onRemove: () => handleRemoveFilter("username"),
    });
  }
  if (roleFilter !== null) {
    activeFilterChips.push({
      key: "roleId",
      label: "Rôle",
      value: filterLabels.roleId || `#${roleFilter}`,
      onRemove: () => handleRemoveFilter("roleId"),
    });
  }

  const hasActiveSearchOrFilters =
    isFiltered || trimmedSearch !== "" || activeFilterChips.length > 0;

  return (
    <DashboardLayout>
      {/* ── Page header ─────────────────────────────────── */}
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
            <UsersRound className="h-6 w-6" />
          </div>
          <div>
            <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Comptes / Gestion
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Gestion des comptes
            </h1>
            <p className="mt-1 max-w-2xl text-muted-foreground">
              Gérez les comptes utilisant l'application, consultez leurs
              informations et suivez leur activité.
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

      {/* ── Search & filter toolbar ─────────────────────── */}
      <div className="mb-6 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative w-full sm:max-w-md sm:flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Rechercher un compte par nom"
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

          <Button
            onClick={() => setFilterModal(true)}
            variant="outline"
            disabled={isLoading}
            className="h-10 gap-2 border-border shadow-sm"
          >
            <Filter className="h-4 w-4" />
            Filtres avancés
            {advancedFilterCount > 0 && (
              <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground">
                {advancedFilterCount}
              </span>
            )}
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
            className="relative mb-4"
          />
        </div>
      )}

      {/* Filtered List Indicator + Active filter chips */}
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

          {activeFilterChips.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {activeFilterChips.map((chip) => (
                <span
                  key={chip.key}
                  className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-background py-1 pl-2.5 pr-1 text-xs font-medium text-foreground shadow-sm"
                >
                  <span className="text-muted-foreground">{chip.label} :</span>
                  {chip.value}
                  <button
                    type="button"
                    onClick={chip.onRemove}
                    aria-label={`Retirer le filtre ${chip.label}`}
                    className="rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Accounts Table ──────────────────────────────── */}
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
                    <ClipboardCheck className="h-4 w-4 text-primary/70" />
                    <span className="text-xs uppercase tracking-wider">
                      Rôle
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
                        Chargement des comptes...
                      </p>
                    </div>
                  </td>
                </tr>
              ) : !hasAccounts ? (
                <tr>
                  <td colSpan={4} className="px-6 py-14 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                        <UsersRound className="h-6 w-6" />
                      </div>
                      <p className="text-sm font-medium text-foreground">
                        Aucun compte trouvé
                      </p>
                      <p className="max-w-sm text-xs text-muted-foreground">
                        {hasActiveSearchOrFilters
                          ? "Aucun compte ne correspond à votre recherche ou à vos filtres actuels."
                          : "Aucun compte enregistré pour le moment."}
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
                orderedAccounts.map((account: Account) => {
                  const isOwnAccount = currentAccount?.id === account.id;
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
                            <div className="flex items-center gap-2">
                              {canViewAccount && !isOwnAccount ? (
                                <Link
                                  to={`/account-management/confirmed/${account.id}`}
                                  className="block truncate font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
                                >
                                  {account.firstname} {account.lastname}
                                </Link>
                              ) : (
                                <span className="block truncate font-medium text-foreground">
                                  {account.firstname} {account.lastname}
                                </span>
                              )}
                              {isOwnAccount && (
                                <Badge
                                  variant="secondary"
                                  className="shrink-0 text-xs"
                                >
                                  Votre compte
                                </Badge>
                              )}
                            </div>
                            <p className="truncate text-xs text-muted-foreground">
                              Compte #{account.id}
                              {account.createdAt
                                ? ` · créé le ${formatDate(account.createdAt)}`
                                : ""}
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
                        <span className="inline-flex max-w-[200px] items-center gap-1.5 rounded-full border border-border/70 bg-muted/40 px-2 py-0.5 text-xs font-medium text-foreground">
                          <ClipboardCheck className="h-3 w-3 shrink-0 text-muted-foreground" />
                          <span className="truncate">
                            {account.role?.name ?? "Aucun rôle"}
                          </span>
                        </span>
                      </td>

                      <td className="px-6 py-4 text-right align-middle">
                        {/* No actions on your own account row. */}
                        {!isOwnAccount && (
                          <div className="flex items-center justify-end gap-1">
                            {canViewAccount && (
                              <Link
                                to={`/account-management/confirmed/${account.id}`}
                                title="Voir les détails"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                              >
                                <Eye className="h-4 w-4" />
                                <span className="sr-only">Voir détails</span>
                              </Link>
                            )}
                            {canDeleteAccount && (
                              <Button
                                onClick={() => {
                                  handleOpenDeleteModal(account);
                                }}
                                variant="ghost"
                                size="sm"
                                disabled={isLoading}
                                title="Supprimer le compte"
                                className="h-8 w-8 p-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                              >
                                <span className="sr-only">Supprimer</span>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        )}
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
