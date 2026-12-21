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
  KeyRound,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  User,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { StatusBanner } from "@/components/reusables/status-banner";
import { ConfirmPasswordResetModal } from "@/components/modals/accounts/ConfirmPasswordResetModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
    className:
      "border-muted-foreground/30 bg-muted text-muted-foreground",
  },
};

function formatDateTime(value: Date | string): string {
  const date = typeof value === "string" ? parseISO(value) : value;
  return format(date, "dd MMM yyyy 'à' HH:mm", { locale: fr });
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

  const renderStatus = (request: PasswordResetRequest) => {
    const status = getPasswordResetRequestStatus(request, now);
    const config = statusConfig[status];
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${config.className}`}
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
      <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Demandes de réinitialisation
          </h1>
          <p className="mt-1 text-sm text-muted-foreground sm:text-base">
            Gérez les demandes de mot de passe oublié des comptes
          </p>
        </div>
      </div>

      {/* Search & Actions Bar */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:mb-8 sm:flex-row sm:items-center">
        <div className="relative w-full flex-1 sm:max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher par nom d'utilisateur"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSearchSubmit();
            }}
            className="h-10 border-input bg-background pl-10 shadow-sm focus-visible:ring-1"
          />
          {isLoading && (
            <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={handleRefresh}
            variant="outline"
            disabled={isLoading}
            className="h-10 flex-1 gap-2 border-border shadow-sm sm:flex-initial"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            Actualiser
          </Button>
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

      {isFiltered && (
        <div className="mb-4 flex items-center justify-between rounded-lg border border-primary/20 bg-primary/5 px-4 py-3">
          <p className="text-sm text-primary">
            Liste filtrée — {total} demande{total !== 1 ? "s" : ""} trouvée
            {total !== 1 ? "s" : ""}
          </p>
          <Button
            variant="ghost"
            size="sm"
            onClick={clearSearch}
            className="h-8 text-xs"
          >
            Réinitialiser
          </Button>
        </div>
      )}

      {/* Requests Cards (Mobile & Tablet) */}
      <div className="block lg:hidden">
        {isLoading && requests.length === 0 ? (
          <div className="rounded-xl border border-border bg-card px-6 py-12 text-center shadow-sm">
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Chargement des demandes...
              </p>
            </div>
          </div>
        ) : !hasRequests ? (
          <div className="rounded-xl border border-border bg-card px-6 py-12 text-center shadow-sm">
            <div className="flex flex-col items-center gap-3">
              <KeyRound className="h-8 w-8 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">
                Aucune demande de réinitialisation trouvée
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {requests.map((request) => {
              const status = getPasswordResetRequestStatus(request, now);
              const isPending = status === "pending";
              const account = request.account;
              return (
                <div
                  key={request.id}
                  className="flex flex-col justify-between gap-3.5 rounded-2xl border border-border/80 bg-card p-4 shadow-sm transition-all hover:border-border hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary ring-1 ring-primary/20">
                        {account?.firstname?.charAt(0)}
                        {account?.lastname?.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-semibold leading-tight text-foreground">
                          {account
                            ? `${account.firstname} ${account.lastname}`
                            : "Compte supprimé"}
                        </h3>
                        <p className="mt-0.5 truncate font-mono text-xs text-muted-foreground">
                          #{request.id} · @{account?.username ?? "-"}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0">{renderStatus(request)}</div>
                  </div>

                  <div className="space-y-1.5 rounded-xl bg-muted/40 px-3 py-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <CalendarClock className="h-3.5 w-3.5 text-primary/70" />
                        Créée le
                      </span>
                      <span className="font-medium text-foreground/90">
                        {formatDateTime(request.createdAt)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <Clock className="h-3.5 w-3.5 text-primary/70" />
                        Expire le
                      </span>
                      <span className="font-medium text-foreground/90">
                        {formatDateTime(
                          getPasswordResetRequestExpiry(request),
                        )}
                      </span>
                    </div>
                  </div>

                  {isPending && (canConfirm || canDeny) && (
                    <div className="flex items-center gap-2 border-t border-border/50 pt-3">
                      {canConfirm && (
                        <Button
                          onClick={() => handleOpenPasswordModal(request)}
                          variant="outline"
                          size="sm"
                          className="h-9 flex-1 gap-1.5 border-emerald-500/25 bg-emerald-500/5 font-medium text-emerald-600 hover:bg-emerald-500/15 hover:text-emerald-600 dark:text-emerald-400"
                        >
                          <CircleCheck className="h-4 w-4" />
                          Accepter
                        </Button>
                      )}
                      {canDeny && (
                        <Button
                          onClick={() => handleOpenDenyModal(request)}
                          variant="outline"
                          size="sm"
                          className="h-9 flex-1 gap-1.5 border-destructive/25 bg-destructive/5 font-medium text-destructive hover:bg-destructive/15 hover:text-destructive"
                        >
                          <CircleX className="h-4 w-4" />
                          Refuser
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

      {/* Requests Table (Desktop) */}
      <div className="hidden overflow-hidden rounded-xl border border-border bg-card shadow-sm lg:block">
        <div className="overflow-x-auto">
          <table className="w-full caption-bottom text-sm">
            <thead className="[&_tr]:border-b">
              <tr className="border-b border-border/50 bg-muted/30 transition-colors hover:bg-muted/40">
                <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-primary" />
                    <span className="uppercase text-xs tracking-wider">
                      Compte
                    </span>
                  </div>
                </th>
                <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <KeyRound className="h-4 w-4 text-primary/70" />
                    <span className="uppercase text-xs tracking-wider">
                      Nom d'utilisateur
                    </span>
                  </div>
                </th>
                <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <CalendarClock className="h-4 w-4 text-primary/70" />
                    <span className="uppercase text-xs tracking-wider">
                      Date de création
                    </span>
                  </div>
                </th>
                <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-primary/70" />
                    <span className="uppercase text-xs tracking-wider">
                      Expiration
                    </span>
                  </div>
                </th>
                <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-primary/70" />
                    <span className="uppercase text-xs tracking-wider">
                      Statut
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
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <KeyRound className="h-8 w-8 text-muted-foreground/40" />
                      <p className="text-sm text-muted-foreground">
                        Aucune demande de réinitialisation trouvée
                      </p>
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
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary ring-1 ring-primary/20">
                            {account?.firstname?.charAt(0)}
                            {account?.lastname?.charAt(0)}
                          </div>
                          <div className="flex flex-col">
                            <span className="font-medium text-foreground">
                              {account
                                ? `${account.firstname} ${account.lastname}`
                                : "Compte supprimé"}
                            </span>
                            <span className="font-mono text-xs text-muted-foreground">
                              #{request.id}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 align-middle">
                        <span className="font-mono text-foreground/80">
                          {account?.username ?? "-"}
                        </span>
                      </td>
                      <td className="px-6 py-4 align-middle">
                        <span className="text-foreground/80">
                          {formatDateTime(request.createdAt)}
                        </span>
                      </td>
                      <td className="px-6 py-4 align-middle">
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
                          <div className="flex items-center justify-end gap-2">
                            {canConfirm && (
                              <Button
                                onClick={() => handleOpenPasswordModal(request)}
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

      {/* Pagination Controls */}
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
