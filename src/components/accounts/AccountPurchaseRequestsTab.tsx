import { useEffect } from "react";
import { Link } from "react-router-dom";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  MessageSquare,
  Package,
  PackageCheck,
  RefreshCw,
  ShoppingCart,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBanner } from "@/components/reusables/status-banner";
import { useAccountPurchaseRequests } from "@/hooks/verified-accounts/useAccountPurchaseRequests";
import { PurchaseRequestEntity } from "@/models/purchaseRequest.model";
import { PermissionName } from "@/models/permissions.enum";
import { useAuthStore } from "@/store/authStore";
import { cn } from "@/lib/utils";

interface AccountPurchaseRequestsTabProps {
  accountId: number;
  active: boolean;
  onTotalChange?: (total: number) => void;
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  try {
    const parsed = parseISO(value);
    if (Number.isNaN(parsed.getTime())) return value;
    return format(parsed, "dd MMMM yyyy", { locale: fr });
  } catch {
    return value;
  }
}

function formatQuantity(value: number): string {
  const safe = Number(value ?? 0);
  if (!Number.isFinite(safe)) return "0";
  return safe.toLocaleString("fr-FR", { maximumFractionDigits: 2 });
}

function getTotalDesiredStock(req: PurchaseRequestEntity): number {
  return (req.purchaseRequestItems ?? []).reduce(
    (sum, item) => sum + Number(item.desiredStock ?? 0),
    0,
  );
}

export function AccountPurchaseRequestsTab({
  accountId,
  active,
  onTotalChange,
}: AccountPurchaseRequestsTabProps) {
  const {
    requests,
    total,
    page,
    pageSize,
    lastPage,
    isLoading,
    error,
    loadNextPage,
    loadPreviousPage,
    refresh,
  } = useAccountPurchaseRequests(accountId, active);

  useEffect(() => {
    onTotalChange?.(total);
  }, [onTotalChange, total]);

  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);

  const totalPages = pageSize > 0 ? Math.ceil(total / pageSize) : 1;
  const hasRequests = requests.length > 0;

  const canViewRequest = (req: PurchaseRequestEntity) =>
    permissionSet.has(
      req.confirmed
        ? PermissionName.VIEW_CONFIRMED_PURCHASE_REQUEST
        : PermissionName.VIEW_PENDING_PURCHASE_REQUEST,
    );

  const getDetailsPath = (req: PurchaseRequestEntity) =>
    req.confirmed
      ? `/purchase-requests/confirmed/${req.id}`
      : `/purchase-requests/pending/${req.id}`;

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      {/* ── Card header ─────────────────────────────────── */}
      <div className="flex flex-col gap-3 border-b border-border/70 bg-muted/30 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
            <ShoppingCart className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-foreground">
              Demandes d’achat
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Demandes d’achat créées par ce compte.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex shrink-0 items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-foreground shadow-sm">
            {isLoading && (
              <Loader2
                className="h-3.5 w-3.5 animate-spin text-muted-foreground"
                aria-label="Actualisation"
              />
            )}
            {total} enregistrement{total > 1 ? "s" : ""}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={refresh}
            disabled={isLoading}
            className="h-8 gap-1.5 shadow-sm"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", isLoading && "animate-spin")}
            />
            Actualiser
          </Button>
        </div>
      </div>

      {error && (
        <div className="px-6 pt-4">
          <StatusBanner variant="danger" title="Erreur" description={error} />
        </div>
      )}

      <div className="relative overflow-x-auto">
        {isLoading && hasRequests && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/60 backdrop-blur-[1px]">
            <div className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-medium text-muted-foreground shadow-sm">
              <Loader2 className="h-4 w-4 animate-spin" />
              Mise à jour...
            </div>
          </div>
        )}

        <table className="w-full caption-bottom text-sm">
          <thead className="[&_tr]:border-b">
            <tr className="border-b border-border/50 bg-muted/20">
              <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <ShoppingCart className="h-4 w-4 text-primary/70" />
                  <span className="text-xs uppercase tracking-wider">
                    Demande
                  </span>
                </div>
              </th>
              <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-primary/70" />
                  <span className="text-xs uppercase tracking-wider">Date</span>
                </div>
              </th>
              <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-primary/70" />
                  <span className="text-xs uppercase tracking-wider">
                    Produits
                  </span>
                </div>
              </th>
              <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-primary/70" />
                  <span className="text-xs uppercase tracking-wider">
                    Observation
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
            {isLoading && !hasRequests ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      Chargement des demandes d’achat...
                    </p>
                  </div>
                </td>
              </tr>
            ) : !hasRequests ? (
              <tr>
                <td colSpan={5} className="px-6 py-14 text-center">
                  <div className="flex flex-col items-center gap-2">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                      <ShoppingCart className="h-6 w-6" />
                    </div>
                    <p className="text-sm font-medium text-foreground">
                      Aucune demande d’achat
                    </p>
                    <p className="max-w-sm text-xs text-muted-foreground">
                      Ce compte n’a encore créé aucune demande d’achat.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              requests.map((req) => {
                const productsCount = req.purchaseRequestItems?.length ?? 0;
                const totalQuantity = getTotalDesiredStock(req);
                const canView = canViewRequest(req);
                const detailsPath = getDetailsPath(req);

                return (
                  <tr
                    key={req.id}
                    className="border-b border-border/50 transition-colors hover:bg-muted/50"
                  >
                    <td className="px-6 py-4 align-middle">
                      <div className="flex items-center gap-3">
                        <div
                          className={cn(
                            "flex h-9 w-9 shrink-0 items-center justify-center rounded-full ring-1",
                            req.confirmed
                              ? "bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:text-emerald-400"
                              : "bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-400",
                          )}
                        >
                          {req.confirmed ? (
                            <PackageCheck className="h-4 w-4" />
                          ) : (
                            <ShoppingCart className="h-4 w-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          {canView ? (
                            <Link
                              to={detailsPath}
                              className="block truncate font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
                            >
                              Demande d’achat #{req.id}
                            </Link>
                          ) : (
                            <span className="block truncate font-medium text-foreground">
                              Demande d’achat #{req.id}
                            </span>
                          )}
                          <span
                            className={cn(
                              "mt-1 inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                              req.confirmed
                                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                : "bg-amber-500/10 text-amber-700 dark:text-amber-400",
                            )}
                          >
                            {req.confirmed ? "Confirmée" : "En attente"}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 align-middle text-foreground/80">
                      {formatDate(req.date)}
                    </td>

                    <td className="px-6 py-4 align-middle">
                      <div className="min-w-[140px] space-y-1">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-xs font-medium text-foreground/80">
                          <Package className="h-3 w-3 text-muted-foreground" />
                          {productsCount} produit
                          {productsCount !== 1 ? "s" : ""}
                        </span>
                        {totalQuantity > 0 && (
                          <p className="text-[11px] text-muted-foreground">
                            {formatQuantity(totalQuantity)} unité
                            {totalQuantity > 1 ? "s" : ""} souhaitée
                            {totalQuantity > 1 ? "s" : ""}
                          </p>
                        )}
                      </div>
                    </td>

                    <td className="px-6 py-4 align-middle text-muted-foreground">
                      {req.observation?.trim() ? (
                        <span
                          className="block max-w-[220px] truncate text-foreground/80"
                          title={req.observation}
                        >
                          {req.observation}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>

                    <td className="px-6 py-4 text-right align-middle">
                      {canView ? (
                        <Link
                          to={detailsPath}
                          title="Voir les détails"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                        >
                          <Eye className="h-4 w-4" />
                          <span className="sr-only">Voir détails</span>
                        </Link>
                      ) : (
                        <span className="text-sm text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {hasRequests && (
        <div className="flex flex-col gap-3 border-t border-border/70 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Page {page} sur {totalPages || 1} — {total} demande
            {total !== 1 ? "s" : ""} au total
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || isLoading}
              onClick={loadPreviousPage}
              className="gap-1"
            >
              <ChevronLeft className="h-4 w-4" />
              Précédent
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={lastPage || isLoading}
              onClick={loadNextPage}
              className="gap-1"
            >
              Suivant
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
