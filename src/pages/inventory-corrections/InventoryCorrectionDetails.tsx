import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Info,
  Loader2,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { StatusBanner } from "@/components/reusables/status-banner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";
import type {
  InventoryCorrection,
  InventoryCorrectionItem,
} from "@/models/inventoryCorrection.model";
import {
  cancelInventoryCorrection,
  completeInventoryCorrection,
  getInventoryCorrection,
  updateInventoryCorrectionItem,
} from "@/services/inventoryCorrection.service";
import {
  deltaTextClass,
  formatDateTime,
  formatSignedStock,
  formatStock,
  getApiErrorMessage,
  parseCount,
  StatusBadge,
  TypeBadge,
} from "./utils";

type SaveState = "idle" | "saving" | "saved" | "error";

function initDrafts(items: InventoryCorrectionItem[]): Record<number, string> {
  return Object.fromEntries(
    items.map((item) => [
      item.id,
      item.countedStock === null ? "" : String(item.countedStock),
    ]),
  );
}

export function InventoryCorrectionDetails() {
  const params = useParams();
  const navigate = useNavigate();
  const correctionId = Number(params.id);

  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = useMemo(
    () => new Set((permissions ?? []).map((permission) => permission.name)),
    [permissions],
  );
  const canUpdate = permissionSet.has(
    PermissionName.UPDATE_INVENTORY_CORRECTION,
  );
  const canComplete = permissionSet.has(
    PermissionName.COMPLETE_INVENTORY_CORRECTION,
  );
  const canCancel = permissionSet.has(
    PermissionName.CANCEL_INVENTORY_CORRECTION,
  );

  const [correction, setCorrection] = useState<InventoryCorrection | null>(
    null,
  );
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [saveStates, setSaveStates] = useState<Record<number, SaveState>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmCompleteOpen, setConfirmCompleteOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const load = useCallback(async () => {
    if (!Number.isFinite(correctionId) || correctionId <= 0) {
      setError("Identifiant de correction invalide");
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const response = await getInventoryCorrection(correctionId);
      setCorrection(response.data);
      setDrafts(initDrafts(response.data.items));
      setSaveStates({});
    } catch (err: unknown) {
      setError(
        getApiErrorMessage(
          err,
          "Erreur lors du chargement de la correction d’inventaire",
        ),
      );
    } finally {
      setIsLoading(false);
    }
  }, [correctionId]);

  useEffect(() => {
    void load();
  }, [load]);

  /**
   * Resolve the value that would be used for a line, accounting for an empty
   * input that still has a previously saved counted value.
   */
  const resolveDraft = useCallback(
    (item: InventoryCorrectionItem) => {
      const raw =
        drafts[item.id] ??
        (item.countedStock === null ? "" : String(item.countedStock));
      const parsed = parseCount(raw);
      if (!parsed.valid) return parsed;
      if (parsed.value === null && item.countedStock !== null) {
        return { valid: true as const, value: Number(item.countedStock) };
      }
      return parsed;
    },
    [drafts],
  );

  const saveItem = useCallback(
    async (item: InventoryCorrectionItem, rawValue: string): Promise<boolean> => {
      const parsed = parseCount(rawValue);
      if (!parsed.valid) {
        toast.error("Veuillez saisir un stock compté valide (0 ou plus)");
        return false;
      }
      if (parsed.value === null) return true;
      if (
        item.countedStock !== null &&
        Number(item.countedStock) === parsed.value
      ) {
        return true;
      }

      setSaveStates((prev) => ({ ...prev, [item.id]: "saving" }));
      try {
        const response = await updateInventoryCorrectionItem(
          correctionId,
          item.id,
          parsed.value,
        );
        setCorrection((prev) =>
          prev
            ? {
                ...prev,
                items: prev.items.map((entry) =>
                  entry.id === item.id ? response.data : entry,
                ),
              }
            : prev,
        );
        setDrafts((prev) => ({
          ...prev,
          [item.id]:
            response.data.countedStock === null
              ? ""
              : String(response.data.countedStock),
        }));
        setSaveStates((prev) => ({ ...prev, [item.id]: "saved" }));
        return true;
      } catch (err: unknown) {
        setSaveStates((prev) => ({ ...prev, [item.id]: "error" }));
        toast.error(
          getApiErrorMessage(err, "Erreur lors de l’enregistrement du stock"),
        );
        return false;
      }
    },
    [correctionId],
  );

  const handleBlur = useCallback(
    (item: InventoryCorrectionItem) => {
      if (!canUpdate) return;
      const raw = drafts[item.id] ?? "";
      const parsed = parseCount(raw);
      if (!parsed.valid) {
        toast.error("Veuillez saisir un stock compté valide (0 ou plus)");
        return;
      }
      if (parsed.value === null) {
        if (item.countedStock !== null) {
          setDrafts((prev) => ({
            ...prev,
            [item.id]: String(item.countedStock),
          }));
        }
        return;
      }
      void saveItem(item, raw);
    },
    [canUpdate, drafts, saveItem],
  );

  const countedCount = useMemo(() => {
    if (!correction) return 0;
    return correction.items.filter((item) => {
      const resolved = resolveDraft(item);
      return resolved.valid && resolved.value !== null;
    }).length;
  }, [correction, resolveDraft]);

  const allLinesValidAndCounted = useMemo(() => {
    if (!correction) return false;
    return correction.items.every((item) => {
      const resolved = resolveDraft(item);
      return resolved.valid && resolved.value !== null;
    });
  }, [correction, resolveDraft]);

  const handleComplete = async () => {
    if (!correction) return;
    setIsCompleting(true);
    try {
      const pending: { item: InventoryCorrectionItem; value: number }[] = [];
      for (const item of correction.items) {
        const resolved = resolveDraft(item);
        if (!resolved.valid) {
          toast.error("Veuillez saisir un stock compté valide (0 ou plus)");
          return;
        }
        if (resolved.value === null) {
          toast.error(
            "Veuillez renseigner le stock compté pour toutes les lignes",
          );
          return;
        }
        if (
          item.countedStock === null ||
          Number(item.countedStock) !== resolved.value
        ) {
          pending.push({ item, value: resolved.value });
        }
      }

      const saveResults = await Promise.all(
        pending.map(({ item, value }) => saveItem(item, String(value))),
      );
      if (saveResults.some((saved) => !saved)) return;

      const response = await completeInventoryCorrection(correctionId);
      setCorrection(response.data);
      setDrafts(initDrafts(response.data.items));
      setSaveStates({});
      setConfirmCompleteOpen(false);
      toast.success("Correction finalisée : le stock a été mis à jour");
    } catch (err: unknown) {
      toast.error(
        getApiErrorMessage(
          err,
          "Erreur lors de la finalisation de la correction",
        ),
      );
    } finally {
      setIsCompleting(false);
    }
  };

  const handleCancel = async (): Promise<boolean> => {
    setIsCancelling(true);
    try {
      const response = await cancelInventoryCorrection(correctionId);
      setCorrection(response.data);
      toast.success("Correction d’inventaire annulée");
      return true;
    } catch (err: unknown) {
      toast.error(
        getApiErrorMessage(
          err,
          "Erreur lors de l’annulation de la correction",
        ),
      );
      return false;
    } finally {
      setIsCancelling(false);
    }
  };

  const backButton = (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="gap-2"
      onClick={() => navigate("/inventory-corrections")}
    >
      <ArrowLeft className="h-4 w-4" />
      Retour
    </Button>
  );

  if (isLoading && !correction) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center gap-3 py-24 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin" />
          <p className="text-sm">Chargement de la correction...</p>
        </div>
      </DashboardLayout>
    );
  }

  if (error && !correction) {
    return (
      <DashboardLayout>
        <div className="mb-6">{backButton}</div>
        <StatusBanner
          variant="danger"
          title="Erreur"
          description={error}
          className="relative"
        />
      </DashboardLayout>
    );
  }

  if (!correction) return null;

  const isInProgress = correction.status === "in_progress";
  const isCompleted = correction.status === "completed";
  const isCancelled = correction.status === "cancelled";
  const totalItems = correction.items.length;
  const progress =
    totalItems > 0 ? Math.round((countedCount / totalItems) * 100) : 0;

  const totalAppliedDelta = correction.items.reduce(
    (total, item) => total + Number(item.appliedDelta ?? 0),
    0,
  );
  const totalInFlightDelta = correction.items.reduce(
    (total, item) => total + Number(item.inFlightDelta ?? 0),
    0,
  );

  return (
    <DashboardLayout>
      <div className="mb-6">{backButton}</div>

      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Correction d’inventaire #{correction.id}
            </h1>
            <StatusBadge status={correction.status} />
            <TypeBadge type={correction.type} />
          </div>
          <p className="text-muted-foreground">
            Démarrée le {formatDateTime(correction.startedAt)}
            {isCompleted && correction.completedAt
              ? ` · Finalisée le ${formatDateTime(correction.completedAt)}`
              : ""}
            {isCancelled && correction.cancelledAt
              ? ` · Annulée le ${formatDateTime(correction.cancelledAt)}`
              : ""}
          </p>
          {correction.notes && (
            <p className="max-w-2xl text-sm text-muted-foreground">
              Note : {correction.notes}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => void load()}
            disabled={isLoading || isCompleting || isCancelling}
            className="gap-2 h-10"
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
            />
            Actualiser
          </Button>
          {isInProgress && canCancel && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setCancelOpen(true)}
              disabled={isCompleting || isCancelling}
              className="h-10 gap-2 text-destructive hover:text-destructive"
            >
              <XCircle className="h-4 w-4" />
              Annuler la correction
            </Button>
          )}
          {isInProgress && canComplete && (
            <Button
              type="button"
              onClick={() => setConfirmCompleteOpen(true)}
              disabled={
                isCompleting ||
                isCancelling ||
                !allLinesValidAndCounted ||
                totalItems === 0
              }
              className="gap-2 h-10"
            >
              {isCompleting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              Terminer la correction
            </Button>
          )}
        </div>
      </div>

      {isInProgress && (
        <>
          <div className="mb-6">
            <StatusBanner
              variant="informative"
              icon={Info}
              title="Stock figé au démarrage"
              description="Le stock affiché ci-dessous est celui enregistré au moment du démarrage. Les entrées, sorties et retours effectués pendant la correction restent actifs : ils seront automatiquement conservés puis fusionnés avec l’écart saisi lors de la finalisation."
            />
          </div>

          <div className="mb-4 rounded-xl border border-border bg-card p-4 shadow-sm">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-medium">
                Progression du comptage
              </span>
              <span className="text-muted-foreground">
                {countedCount} / {totalItems} ligne
                {totalItems > 1 ? "s" : ""} comptée
                {countedCount > 1 ? "s" : ""} ({progress}%)
              </span>
            </div>
            <Progress value={progress} className="h-2" />
            {!allLinesValidAndCounted && (
              <p className="mt-2 text-xs text-muted-foreground">
                Renseignez un stock compté valide pour toutes les lignes afin de
                pouvoir finaliser la correction.
              </p>
            )}
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full caption-bottom text-sm">
                <thead className="[&_tr]:border-b">
                  <tr className="border-b border-border/50 bg-muted/30">
                    <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                      <span className="uppercase text-xs tracking-wider">
                        Produit
                      </span>
                    </th>
                    <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                      <span className="uppercase text-xs tracking-wider">
                        Dépôt
                      </span>
                    </th>
                    <th className="h-12 px-6 text-right align-middle font-medium text-muted-foreground">
                      <span className="uppercase text-xs tracking-wider">
                        Stock figé
                      </span>
                    </th>
                    <th className="h-12 px-6 text-right align-middle font-medium text-muted-foreground">
                      <span className="uppercase text-xs tracking-wider">
                        Stock compté
                      </span>
                    </th>
                    <th className="h-12 px-6 text-right align-middle font-medium text-muted-foreground">
                      <span className="uppercase text-xs tracking-wider">
                        Écart saisi
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody className="[&_tr:last-child]:border-0">
                  {correction.items.map((item) => {
                    const resolved = resolveDraft(item);
                    const countedValue =
                      resolved.valid && resolved.value !== null
                        ? resolved.value
                        : null;
                    const enteredDelta =
                      countedValue === null
                        ? null
                        : Math.round((countedValue - item.snapshotStock) * 100) /
                          100;
                    const state = saveStates[item.id] ?? "idle";

                    return (
                      <tr
                        key={item.id}
                        className="border-b border-border/50 transition-colors hover:bg-muted/50"
                      >
                        <td className="px-6 py-4 align-middle">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/20">
                              <ClipboardCheck className="h-4 w-4" />
                            </div>
                            <div>
                              <p className="font-medium text-foreground">
                                {item.productName ??
                                  `Produit #${item.productId}`}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                #{item.productId}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 align-middle text-muted-foreground">
                          {item.warehouseName ??
                            `Dépôt #${item.warehouseId}`}
                        </td>
                        <td className="px-6 py-4 text-right align-middle font-medium tabular-nums">
                          {formatStock(item.snapshotStock)}
                        </td>
                        <td className="px-6 py-4 align-middle">
                          <div className="flex flex-col items-end gap-1">
                            <Input
                              type="number"
                              min={0}
                              step="0.01"
                              inputMode="decimal"
                              value={drafts[item.id] ?? ""}
                              onChange={(event) => {
                                const value = event.target.value;
                                setDrafts((prev) => ({
                                  ...prev,
                                  [item.id]: value,
                                }));
                                setSaveStates((prev) => ({
                                  ...prev,
                                  [item.id]: "idle",
                                }));
                              }}
                              onBlur={() => handleBlur(item)}
                              onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                  event.currentTarget.blur();
                                }
                              }}
                              disabled={
                                !canUpdate || isCompleting || state === "saving"
                              }
                              placeholder="0"
                              className="h-9 w-32 text-right tabular-nums"
                            />
                            {state === "saving" && (
                              <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                                <Loader2 className="h-3 w-3 animate-spin" />
                                Enregistrement...
                              </span>
                            )}
                            {state === "saved" && (
                              <span className="flex items-center gap-1 text-[11px] text-emerald-600">
                                <Check className="h-3 w-3" />
                                Enregistré
                              </span>
                            )}
                            {state === "error" && (
                              <span className="flex items-center gap-1 text-[11px] text-destructive">
                                <AlertTriangle className="h-3 w-3" />
                                Échec
                              </span>
                            )}
                          </div>
                        </td>
                        <td
                          className={`px-6 py-4 text-right align-middle font-medium tabular-nums ${deltaTextClass(enteredDelta)}`}
                        >
                          {formatSignedStock(enteredDelta)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {isCompleted && (
        <>
          <div className="mb-6">
            <StatusBanner
              variant="informative"
              icon={CheckCircle2}
              title="Correction finalisée"
              description="Le stock final a été calculé en ajoutant l’écart saisi au stock présent au moment de la clôture. Les mouvements effectués pendant le comptage ont ainsi été conservés."
            />
          </div>

          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Lignes corrigées
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums">
                {totalItems}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Écart total appliqué
              </p>
              <p
                className={`mt-1 text-2xl font-bold tabular-nums ${deltaTextClass(totalAppliedDelta)}`}
              >
                {formatSignedStock(totalAppliedDelta)}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Variation pendant le comptage
              </p>
              <p
                className={`mt-1 text-2xl font-bold tabular-nums ${deltaTextClass(totalInFlightDelta)}`}
              >
                {formatSignedStock(totalInFlightDelta)}
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full caption-bottom text-sm">
                <thead className="[&_tr]:border-b">
                  <tr className="border-b border-border/50 bg-muted/30">
                    <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                      <span className="uppercase text-xs tracking-wider">
                        Produit
                      </span>
                    </th>
                    <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                      <span className="uppercase text-xs tracking-wider">
                        Dépôt
                      </span>
                    </th>
                    <th className="h-12 px-6 text-right align-middle font-medium text-muted-foreground">
                      <span className="uppercase text-xs tracking-wider">
                        Stock figé
                      </span>
                    </th>
                    <th className="h-12 px-6 text-right align-middle font-medium text-muted-foreground">
                      <span className="uppercase text-xs tracking-wider">
                        Stock compté
                      </span>
                    </th>
                    <th className="h-12 px-6 text-right align-middle font-medium text-muted-foreground">
                      <span className="uppercase text-xs tracking-wider">
                        Écart saisi
                      </span>
                    </th>
                    <th className="h-12 px-6 text-right align-middle font-medium text-muted-foreground">
                      <span className="uppercase text-xs tracking-wider">
                        Variation en cours
                      </span>
                    </th>
                    <th className="h-12 px-6 text-right align-middle font-medium text-muted-foreground">
                      <span className="uppercase text-xs tracking-wider">
                        Stock à la clôture
                      </span>
                    </th>
                    <th className="h-12 px-6 text-right align-middle font-medium text-muted-foreground">
                      <span className="uppercase text-xs tracking-wider">
                        Stock final
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody className="[&_tr:last-child]:border-0">
                  {correction.items.map((item) => (
                    <tr
                      key={item.id}
                      className="border-b border-border/50 transition-colors hover:bg-muted/50"
                    >
                      <td className="whitespace-nowrap px-6 py-4 align-middle">
                        <div>
                          <p className="font-medium text-foreground">
                            {item.productName ?? `Produit #${item.productId}`}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            #{item.productId}
                          </p>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 align-middle text-muted-foreground">
                        {item.warehouseName ?? `Dépôt #${item.warehouseId}`}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-right align-middle tabular-nums">
                        {formatStock(item.snapshotStock)}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-right align-middle tabular-nums">
                        {formatStock(item.countedStock)}
                      </td>
                      <td
                        className={`whitespace-nowrap px-6 py-4 text-right align-middle font-medium tabular-nums ${deltaTextClass(item.appliedDelta)}`}
                      >
                        {formatSignedStock(item.appliedDelta)}
                      </td>
                      <td
                        className={`whitespace-nowrap px-6 py-4 text-right align-middle font-medium tabular-nums ${deltaTextClass(item.inFlightDelta)}`}
                      >
                        {formatSignedStock(item.inFlightDelta)}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-right align-middle tabular-nums">
                        {formatStock(item.liveAtCompletion)}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-right align-middle font-bold tabular-nums text-foreground">
                        {formatStock(item.finalStock)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {isCancelled && (
        <>
          <div className="mb-6">
            <StatusBanner
              variant="warning"
              icon={XCircle}
              title="Correction annulée"
              description="Cette correction a été annulée. Aucun stock n’a été modifié."
            />
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full caption-bottom text-sm">
                <thead className="[&_tr]:border-b">
                  <tr className="border-b border-border/50 bg-muted/30">
                    <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                      <span className="uppercase text-xs tracking-wider">
                        Produit
                      </span>
                    </th>
                    <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                      <span className="uppercase text-xs tracking-wider">
                        Dépôt
                      </span>
                    </th>
                    <th className="h-12 px-6 text-right align-middle font-medium text-muted-foreground">
                      <span className="uppercase text-xs tracking-wider">
                        Stock figé
                      </span>
                    </th>
                    <th className="h-12 px-6 text-right align-middle font-medium text-muted-foreground">
                      <span className="uppercase text-xs tracking-wider">
                        Stock compté
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody className="[&_tr:last-child]:border-0">
                  {correction.items.map((item) => (
                    <tr
                      key={item.id}
                      className="border-b border-border/50 transition-colors hover:bg-muted/50"
                    >
                      <td className="px-6 py-4 align-middle">
                        <p className="font-medium text-foreground">
                          {item.productName ?? `Produit #${item.productId}`}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          #{item.productId}
                        </p>
                      </td>
                      <td className="px-6 py-4 align-middle text-muted-foreground">
                        {item.warehouseName ?? `Dépôt #${item.warehouseId}`}
                      </td>
                      <td className="px-6 py-4 text-right align-middle tabular-nums">
                        {formatStock(item.snapshotStock)}
                      </td>
                      <td className="px-6 py-4 text-right align-middle tabular-nums">
                        {formatStock(item.countedStock)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <Dialog
        open={confirmCompleteOpen}
        onOpenChange={(next) => {
          if (isCompleting) return;
          setConfirmCompleteOpen(next);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <CheckCircle2 className="h-5 w-5 text-primary" />
              Finaliser la correction ?
            </DialogTitle>
            <DialogDescription>
              L’écart entre le stock compté et le stock figé sera appliqué au
              stock actuel. Les mouvements effectués depuis le début de la
              correction seront conservés.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmCompleteOpen(false)}
              disabled={isCompleting}
            >
              Retour
            </Button>
            <Button
              type="button"
              onClick={() => void handleComplete()}
              disabled={isCompleting}
              className="gap-2"
            >
              {isCompleting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              Finaliser et appliquer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteModal
        open={cancelOpen}
        onOpenChange={(next) => {
          if (isCancelling) return;
          setCancelOpen(next);
        }}
        onConfirm={handleCancel}
        title="Annuler la correction d’inventaire ?"
        description="Les stocks comptés seront perdus et aucune modification de stock ne sera appliquée."
        confirmLabel="Annuler la correction"
        error={null}
      />
    </DashboardLayout>
  );
}
