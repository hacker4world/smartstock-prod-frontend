import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import {
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleX,
  Clock,
  Filter,
  KeyRound,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  User,
  UserRoundPen,
  X,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { StatusBanner } from "@/components/reusables/status-banner";
import { ConfirmPasswordResetModal } from "@/components/modals/accounts/ConfirmPasswordResetModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { usePasswordResetRequests } from "@/hooks/password-reset-requests/usePasswordResetRequests";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";
import {
  type PasswordResetRequest,
  type PasswordResetRequestStatus,
  getPasswordResetRequestExpiry,
  getPasswordResetRequestStatus,
} from "@/models/PasswordResetRequest.model";

const statusConfig: Record<
  PasswordResetRequestStatus,
  { label: string; className: string }
> = {
  pending: {
    label: "En attente",
    className:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  expired: {
    label: "Expirée",
    className:
      "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  invalid: {
    label: "Invalidée",
    className: "border-muted-foreground/30 bg-muted text-muted-foreground",
  },
};

function formatDateTime(value: Date | string): string {
  const date = typeof value === "string" ? parseISO(value) : value;
  return format(date, "dd MMMM yyyy 'à' HH:mm", { locale: fr });
}

export const PasswordResetRequests = () => {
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
    clearSearch,
    appliedUsername,
    handleRefresh,
    handleLoadNextPage,
    handleLoadPreviousPage,
    selectedRequest,
    setSelectedRequest,
    showDenyModal,
    setShowDenyModal,
    denyError,
    showPasswordModal,
    setShowPasswordModal,
    passwordError,
    handleOpenPasswordModal,
    handleOpenDenyModal,
    handleConfirmPassword,
    handleDenyRequest,
  } = usePasswordResetRequests();

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(interval);
  }, []);

  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canConfirm = permissionSet.has(
    PermissionName.CONFIRM_PASSWORD_RESET_REQUEST,
  );
  const canDeny = permissionSet.has(PermissionName.DENY_PASSWORD_RESET_REQUEST);

  const totalPages = Math.ceil(total / pageSize) || 1;
  const hasRequests = requests.length > 0;

  const trimmedUsername = (appliedUsername ?? "").trim();
  const hasActiveSearchOrFilters = isFiltered || trimmedUsername !== "";

  const renderStatus = (request: PasswordResetRequest) => {
    const status = getPasswordResetRequestStatus(request, now);
    const config = statusConfig[status];
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${config.className}`}
      >
        {status === "pending" && <ShieldCheck className="h-3.5 w-3.5" />}
        {status === "expired" && <Clock className="h-3.5 w-3.5" />}
        {status === "invalid" && <CircleX className="h-3.5 w-3.5" />}
        {config.label}
      </span>
    );
  };

  return (
    <DashboardLayout>
      {/* ── Page header ─────────────────────────────────── */}
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
            <KeyRound className="h-6 w-6" />
          </div>
          <div>
            <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Comptes / Sécurité
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Demandes de réinitialisation
            </h1>
            <p className="mt-1 max-w-2xl text-muted-foreground">
              Gérez les demandes de mot de passe oublié des comptes et
              consultez leur statut.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={handleRefresh}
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
                placeholder="Rechercher par nom d'utilisateur"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSearchSubmit();
                }}
                disabled={isLoading}
                className="h-10 border-input bg-background pl-9 pr-9 shadow-sm focus-visible:ring-1"
              />
              {isLoading ? (
                <Loader2 className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
              ) : searchInput ? (
                <button
                  type="button"
                  onClick={clearSearch}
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
                — {total} demande{total !== 1 ? "s" : ""} trouvée
                {total !== 1 ? "s" : ""}
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearSearch}
              className="h-8 gap-1.5 self-start text-xs text-primary hover:bg-primary/10 sm:self-auto"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Réinitialiser
            </Button>
          </div>

          {trimmedUsername && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-background py-1 pl-2.5 pr-1 text-xs font-medium text-foreground shadow-sm">
                <span className="text-muted-foreground">
                  Nom d'utilisateur :
                </span>
                {trimmedUsername}
                <button
                  type="button"
                  onClick={clearSearch}
                  aria-label="Retirer le filtre Nom d'utilisateur"
                  className="rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            </div>
          )}
        </div>
      )}

      {/* ── Password Reset Requests Table ───────────────── */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        {isLoading && requests.length > 0 && (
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
                    <CalendarClock className="h-4 w-4 text-primary/70" />
                    <span className="text-xs uppercase tracking-wider">
                      Date de création
                    </span>
                  </div>
                </th>
                <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-primary/70" />
                    <span className="text-xs uppercase tracking-wider">
                      Expiration
                    </span>
                  </div>
                </th>
                <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-primary/70" />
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
              {isLoading && requests.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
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
                  <td colSpan={6} className="px-6 py-14 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                        <KeyRound className="h-6 w-6" />
                      </div>
                      <p className="text-sm font-medium text-foreground">
                        Aucune demande de réinitialisation trouvée
                      </p>
                      <p className="max-w-sm text-xs text-muted-foreground">
                        {hasActiveSearchOrFilters
                          ? "Aucune demande ne correspond à votre recherche actuelle."
                          : "Les demandes de mot de passe oublié apparaîtront ici."}
                      </p>
                      {hasActiveSearchOrFilters && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={clearSearch}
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
                requests.map((request) => {
                  const status = getPasswordResetRequestStatus(request, now);
                  const isPending = status === "pending";
                  const account = request.account;
                  return (
                    <tr
                      key={request.id}
                      className="border-b border-border/50 transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted"
                    >
                      <td className="px-6 py-4 align-middle">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary ring-1 ring-primary/20">
                            {account?.firstname?.charAt(0)}
                            {account?.lastname?.charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <span className="block truncate font-medium text-foreground">
                              {account
                                ? `${account.firstname} ${account.lastname}`
                                : "Compte supprimé"}
                            </span>
                            <span className="block truncate font-mono text-xs text-muted-foreground">
                              Demande #{request.id}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 align-middle">
                        <span className="font-mono text-foreground/80">
                          @{account?.username ?? "-"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 align-middle">
                        <span className="text-foreground/80">
                          {formatDateTime(request.createdAt)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 align-middle">
                        <span className="text-foreground/80">
                          {formatDateTime(
                            getPasswordResetRequestExpiry(request),
                          )}
                        </span>
                      </td>
                      <td className="px-6 py-4 align-middle">
                        {renderStatus(request)}
                      </td>
                      <td className="px-6 py-4 text-right align-middle">
                        {isPending && (canConfirm || canDeny) ? (
                          <div className="flex items-center justify-end gap-1">
                            {canConfirm && (
                              <Button
                                onClick={() =>
                                  handleOpenPasswordModal(request)
                                }
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0 text-muted-foreground hover:bg-emerald-500/10 hover:text-emerald-600"
                                title="Accepter la demande"
                              >
                                <span className="sr-only">Accepter</span>
                                <CircleCheck className="h-4 w-4" />
                              </Button>
                            )}
                            {canDeny && (
                              <Button
                                onClick={() => handleOpenDenyModal(request)}
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                title="Refuser la demande"
                              >
                                <span className="sr-only">Refuser</span>
                                <CircleX className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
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
      {hasRequests && (
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Page {page} sur {totalPages} — {total} demande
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

      <ConfirmPasswordResetModal
        open={showPasswordModal}
        onOpenChange={(open) => {
          setShowPasswordModal(open);
          if (!open) setSelectedRequest(null);
        }}
        request={selectedRequest}
        error={passwordError}
        onConfirm={handleConfirmPassword}
      />

      <ConfirmDeleteModal
        title="Refuser la demande"
        description={`Voulez-vous vraiment refuser la demande de réinitialisation de ${
          selectedRequest?.account?.username ?? "ce compte"
        } ? Elle ne pourra plus être utilisée.`}
        confirmLabel="Refuser"
        error={denyError}
        open={showDenyModal}
        onOpenChange={(open) => {
          setShowDenyModal(open);
          if (!open) setSelectedRequest(null);
        }}
        onConfirm={handleDenyRequest}
      />
    </DashboardLayout>
  );
};
