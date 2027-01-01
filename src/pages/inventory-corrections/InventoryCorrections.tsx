import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowRight,
  Check,
  ClipboardCheck,
  Eye,
  Loader2,
  Plus,
  RefreshCw,
  Warehouse as WarehouseIcon,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { StatusBanner } from "@/components/reusables/status-banner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";
import type {
  InventoryCorrection,
  InventoryCorrectionStatus,
  InventoryCorrectionSummary,
  InventoryCorrectionType,
} from "@/models/inventoryCorrection.model";
import type { WarehouseResponse } from "@/models/Warehouse.model";
import { getAllWarehouses } from "@/services/warehouse.service";
import {
  formatDateTime,
  getApiErrorMessage,
  StatusBadge,
  TypeBadge,
} from "./utils";
import {
  getInventoryCorrections,
  startInventoryCorrection,
} from "@/services/inventoryCorrection.service";

type StatusFilter = "all" | InventoryCorrectionStatus;

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Toutes" },
  { value: "in_progress", label: "En cours" },
  { value: "completed", label: "Finalisées" },
  { value: "cancelled", label: "Annulées" },
];

const TYPE_OPTIONS: {
  value: InventoryCorrectionType;
  label: string;
  description: string;
}[] = [
  {
    value: "annual",
    label: "Annuelle",
    description: "Inventaire de fin d’année",
  },
  {
    value: "monthly",
    label: "Mensuelle",
    description: "Inventaire périodique mensuel",
  },
  {
    value: "unopinionated",
    label: "Ponctuelle",
    description: "Correction non planifiée",
  },
];

function StartCorrectionDialog({
  open,
  onOpenChange,
  onStarted,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStarted: (correction: InventoryCorrection) => void;
}) {
  const [warehouses, setWarehouses] = useState<WarehouseResponse[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [type, setType] = useState<InventoryCorrectionType>("unopinionated");
  const [notes, setNotes] = useState("");
  const [isLoadingWarehouses, setIsLoadingWarehouses] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setIsLoadingWarehouses(true);
    setError(null);
    getAllWarehouses()
      .then((response) => {
        if (cancelled) return;
        setWarehouses(response.data);
        setSelectedIds(
          new Set(response.data.map((warehouse) => warehouse.id)),
        );
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(
          getApiErrorMessage(err, "Erreur lors du chargement des dépôts"),
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoadingWarehouses(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      setNotes("");
      setType("unopinionated");
      setError(null);
    }
  }, [open]);

  const toggleWarehouse = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allSelected =
    warehouses.length > 0 && selectedIds.size === warehouses.length;

  const handleSubmit = async () => {
    if (selectedIds.size === 0) {
      setError("Sélectionnez au moins un dépôt");
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      const response = await startInventoryCorrection({
        type,
        warehouseIds: Array.from(selectedIds),
        notes: notes.trim() || undefined,
      });
      toast.success(`Correction d’inventaire #${response.data.id} démarrée`);
      onStarted(response.data);
    } catch (err: unknown) {
      setError(
        getApiErrorMessage(
          err,
          "Erreur lors du démarrage de la correction d’inventaire",
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (isSubmitting) return;
        onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <ClipboardCheck className="h-5 w-5 text-primary" />
            Nouvelle correction d’inventaire
          </DialogTitle>
          <DialogDescription>
            Le stock actuel des produits des dépôts sélectionnés sera figé pour
            cette correction. Les mouvements effectués pendant le comptage
            seront conservés et ajoutés à la clôture.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <StatusBanner variant="danger" title="Erreur" description={error} />
        )}

        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm font-medium">Type de correction</p>
            <div className="grid gap-2 sm:grid-cols-3">
              {TYPE_OPTIONS.map((option) => {
                const selected = type === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setType(option.value)}
                    disabled={isSubmitting}
                    aria-pressed={selected}
                    className={`flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors ${
                      selected
                        ? "border-primary bg-primary/5 ring-1 ring-primary"
                        : "border-border hover:bg-muted/60"
                    }`}
                  >
                    <span className="text-sm font-semibold">
                      {option.label}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {option.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">Dépôts concernés</p>
              {warehouses.length > 0 && (
                <button
                  type="button"
                  className="text-xs font-medium text-primary hover:underline"
                  onClick={() =>
                    setSelectedIds(
                      allSelected
                        ? new Set()
                        : new Set(warehouses.map((warehouse) => warehouse.id)),
                    )
                  }
                  disabled={isLoadingWarehouses || isSubmitting}
                >
                  {allSelected ? "Tout désélectionner" : "Tout sélectionner"}
                </button>
              )}
            </div>

            {isLoadingWarehouses ? (
              <div className="flex items-center gap-2 rounded-lg border border-border p-4 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Chargement des dépôts...
              </div>
            ) : warehouses.length === 0 ? (
              <div className="rounded-lg border border-border p-4 text-sm text-muted-foreground">
                Aucun dépôt disponible.
              </div>
            ) : (
              <div className="max-h-60 space-y-1 overflow-y-auto rounded-lg border border-border p-2">
                {warehouses.map((warehouse) => (
                  <label
                    key={warehouse.id}
                    className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-sm transition-colors hover:bg-muted/60"
                  >
                    <Checkbox
                      checked={selectedIds.has(warehouse.id)}
                      onCheckedChange={() => toggleWarehouse(warehouse.id)}
                      disabled={isSubmitting}
                    />
                    <WarehouseIcon className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">{warehouse.name}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="inventory-correction-notes"
              className="text-sm font-medium"
            >
              Note (optionnelle)
            </label>
            <Textarea
              id="inventory-correction-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Ex: Inventaire mensuel du dépôt principal"
              maxLength={1000}
              disabled={isSubmitting}
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Annuler
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={
              isSubmitting ||
              isLoadingWarehouses ||
              warehouses.length === 0 ||
              selectedIds.size === 0
            }
            className="gap-2"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            Démarrer la correction
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function InventoryCorrections() {
  const navigate = useNavigate();
  const permissions = useAuthStore((state) => state.permissions);
  const canCreate = useMemo(
    () =>
      (permissions ?? []).some(
        (permission) =>
          permission.name === PermissionName.CREATE_INVENTORY_CORRECTION,
      ),
    [permissions],
  );

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [corrections, setCorrections] = useState<
    InventoryCorrectionSummary[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showStartDialog, setShowStartDialog] = useState(false);

  const loadCorrections = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await getInventoryCorrections(
        statusFilter === "all" ? undefined : statusFilter,
      );
      setCorrections(response.data);
    } catch (err: unknown) {
      setError(
        getApiErrorMessage(
          err,
          "Erreur lors du chargement des corrections d’inventaire",
        ),
      );
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadCorrections();
  }, [loadCorrections]);

  return (
    <DashboardLayout>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Corrections d’inventaire
          </h1>
          <p className="text-muted-foreground mt-1">
            Comptez le stock réel, puis fusionnez l’écart avec les mouvements en
            cours
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => void loadCorrections()}
            variant="outline"
            disabled={isLoading}
            className="gap-2 border-border h-10 shadow-sm"
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
            />
            Actualiser
          </Button>
          {canCreate && (
            <Button
              onClick={() => setShowStartDialog(true)}
              className="gap-2 h-10 shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Nouvelle correction
            </Button>
          )}
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <Button
            key={filter.value}
            type="button"
            size="sm"
            variant={statusFilter === filter.value ? "default" : "outline"}
            onClick={() => setStatusFilter(filter.value)}
            className="h-9"
          >
            {filter.label}
          </Button>
        ))}
      </div>

      {error && (
        <div className="mb-6">
          <StatusBanner
            variant="danger"
            title="Erreur"
            description={error}
            className="relative"
          />
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full caption-bottom text-sm">
            <thead className="[&_tr]:border-b">
              <tr className="border-b border-border/50 bg-muted/30">
                <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                  <span className="uppercase text-xs tracking-wider">
                    Correction
                  </span>
                </th>
                <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                  <span className="uppercase text-xs tracking-wider">
                    Type
                  </span>
                </th>
                <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                  <span className="uppercase text-xs tracking-wider">
                    Début
                  </span>
                </th>
                <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                  <span className="uppercase text-xs tracking-wider">
                    Statut
                  </span>
                </th>
                <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                  <span className="uppercase text-xs tracking-wider">
                    Progression
                  </span>
                </th>
                <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                  <span className="uppercase text-xs tracking-wider">Note</span>
                </th>
                <th className="h-12 px-6 text-right align-middle font-medium text-muted-foreground">
                  <span className="uppercase text-xs tracking-wider">
                    Actions
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="[&_tr:last-child]:border-0">
              {isLoading && corrections.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">
                        Chargement des corrections...
                      </p>
                    </div>
                  </td>
                </tr>
              ) : corrections.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <ClipboardCheck className="h-8 w-8 text-muted-foreground/40" />
                      <p className="text-sm text-muted-foreground">
                        Aucune correction d’inventaire trouvée
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                corrections.map((correction) => {
                  const progress =
                    correction.totalItems > 0
                      ? Math.round(
                          (correction.countedItems / correction.totalItems) *
                            100,
                        )
                      : 0;
                  return (
                    <tr
                      key={correction.id}
                      className="border-b border-border/50 transition-colors hover:bg-muted/50"
                    >
                      <td className="px-6 py-4 align-middle">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/20">
                            <ClipboardCheck className="h-4 w-4" />
                          </div>
                          <span className="font-semibold text-foreground">
                            #{correction.id}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 align-middle">
                        <TypeBadge type={correction.type} />
                      </td>
                      <td className="px-6 py-4 align-middle text-muted-foreground">
                        {formatDateTime(correction.startedAt)}
                      </td>
                      <td className="px-6 py-4 align-middle">
                        <StatusBadge status={correction.status} />
                      </td>
                      <td className="px-6 py-4 align-middle">
                        <div className="min-w-[140px] space-y-1.5">
                          <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>
                              {correction.countedItems} /{" "}
                              {correction.totalItems}
                            </span>
                            <span>{progress}%</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                            <div
                              className="h-full rounded-full bg-primary transition-all"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="max-w-[220px] truncate px-6 py-4 align-middle text-muted-foreground">
                        {correction.notes || "—"}
                      </td>
                      <td className="px-6 py-4 text-right align-middle">
                        <Button
                          type="button"
                          size="sm"
                          variant={
                            correction.status === "in_progress"
                              ? "default"
                              : "outline"
                          }
                          className="gap-2"
                          onClick={() =>
                            navigate(`/inventory-corrections/${correction.id}`)
                          }
                        >
                          {correction.status === "in_progress" ? (
                            <>
                              Continuer
                              <ArrowRight className="h-3.5 w-3.5" />
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5" />
                              {correction.status === "completed"
                                ? "Récapitulatif"
                                : "Détails"}
                            </>
                          )}
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <StartCorrectionDialog
        open={showStartDialog}
        onOpenChange={setShowStartDialog}
        onStarted={(correction) => {
          setShowStartDialog(false);
          navigate(`/inventory-corrections/${correction.id}`);
        }}
      />
    </DashboardLayout>
  );
}
