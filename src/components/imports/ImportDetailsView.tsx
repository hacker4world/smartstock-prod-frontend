import { ReactNode, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusBanner } from "@/components/reusables/status-banner";
import {
  ImportItemResponse,
  ImportResponse,
  getImportItemTotalStock,
} from "@/models/import-export.dtos";
import { base_url } from "@/services/axios.client";
import { cn } from "@/lib/utils";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import {
  ArrowLeft,
  Boxes,
  Building2,
  CalendarDays,
  ClipboardList,
  Coins,
  ExternalLink,
  Factory,
  FileDown,
  FileText,
  Info,
  Package,
  PackageCheck,
  User,
  Warehouse,
} from "lucide-react";

// ─────────────────────────────────────────────────────────────────────────────
// Formatting helpers
// ─────────────────────────────────────────────────────────────────────────────

function formatNumber(value: number, maximumFractionDigits = 0): string {
  const safe = Number(value ?? 0);
  if (!Number.isFinite(safe)) return "0";
  return safe.toLocaleString("fr-FR", { maximumFractionDigits });
}

function formatPrice(value: number): string {
  const safe = Number(value ?? 0);
  if (!Number.isFinite(safe)) return "0,00 DT";
  return `${safe.toLocaleString("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} DT`;
}

function formatDate(value: string | null): string {
  if (!value) return "—";
  const parsed = parseISO(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return format(parsed, "dd MMMM yyyy", { locale: fr });
}

function formatDateTime(value: string | null): string {
  if (!value) return "—";
  const parsed = parseISO(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return format(parsed, "dd MMMM yyyy 'à' HH:mm", { locale: fr });
}

function getFileName(filePath: string | null): string | null {
  if (!filePath) return null;
  const parts = filePath.split("/");
  return parts[parts.length - 1] || null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Per-warehouse aggregation
// ─────────────────────────────────────────────────────────────────────────────

interface WarehouseAggregate {
  key: string;
  name: string;
  totalStock: number;
  entries: { productName: string; quantity: number }[];
}

function aggregateWarehouseStocks(
  items: ImportItemResponse[],
): WarehouseAggregate[] {
  const map = new Map<string, WarehouseAggregate>();

  for (const item of items) {
    const productName = item.product?.name ?? "Produit";
    for (const entry of item.warehouseStocks ?? []) {
      const key = String(
        entry.warehouseId ?? entry.warehouse?.id ?? `entry-${entry.id}`,
      );
      const current = map.get(key) ?? {
        key,
        name: entry.warehouse?.name ?? "Dépôt",
        totalStock: 0,
        entries: [],
      };
      const quantity = Number(entry.enteredStock ?? 0);
      current.totalStock += quantity;
      current.entries.push({ productName, quantity });
      map.set(key, current);
    }
  }

  return Array.from(map.values()).sort((a, b) => b.totalStock - a.totalStock);
}

function getTotalQuantity(items: ImportItemResponse[]): number {
  return items.reduce((sum, item) => sum + getImportItemTotalStock(item), 0);
}

function getTotalAmount(items: ImportItemResponse[]): number {
  return items.reduce(
    (sum, item) =>
      sum + getImportItemTotalStock(item) * Number(item.unitPrice ?? 0),
    0,
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Presentational primitives (shared visual language with the product details)
// ─────────────────────────────────────────────────────────────────────────────

function VitalTile({
  icon,
  label,
  value,
  hint,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-border/70 bg-background p-4 shadow-sm">
      <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {icon}
        {label}
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <span className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
        {icon}
        {label}
      </span>
      <span className="min-w-0 break-words text-right text-sm font-medium text-foreground">
        {value}
      </span>
    </div>
  );
}

function getStatusMeta(confirmed: boolean) {
  return confirmed
    ? {
        label: "Entrée confirmée",
        dot: "bg-emerald-500",
        className:
          "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-400",
      }
    : {
        label: "En attente de confirmation",
        dot: "bg-amber-500",
        className:
          "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-400",
      };
}

// ─────────────────────────────────────────────────────────────────────────────
// Overview (vital entry data + stock per warehouse)
// ─────────────────────────────────────────────────────────────────────────────

function ImportOverview({ importData }: { importData: ImportResponse }) {
  const items = importData.importItems ?? [];
  const status = getStatusMeta(importData.confirmed);
  const totalQuantity = getTotalQuantity(items);
  const totalAmount = getTotalAmount(items);
  const warehouseAggregates = useMemo(
    () => aggregateWarehouseStocks(items),
    [items],
  );
  const accountLabel = importData.account
    ? `${importData.account.firstname} ${importData.account.lastname}`.trim()
    : "Non renseigné";

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-border/70 bg-muted/30 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
            <ClipboardList className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Données vitales de l'entrée
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Vue d'ensemble des produits reçus, des quantités et de leur
              répartition par dépôt.
            </p>
          </div>
        </div>
        <span
          className={cn(
            "inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium",
            status.className,
          )}
        >
          <span className={cn("h-1.5 w-1.5 rounded-full", status.dot)} />
          {status.label}
        </span>
      </div>

      <div className="space-y-6 p-6">
        {/* Key metrics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <VitalTile
            icon={<CalendarDays className="h-3.5 w-3.5" />}
            label="Date de l'entrée"
            value={formatDate(importData.date)}
            hint={`Créée le ${formatDateTime(importData.createdAt)}`}
          />
          <VitalTile
            icon={<Boxes className="h-3.5 w-3.5" />}
            label="Produits"
            value={String(items.length)}
            hint={`${formatNumber(totalQuantity)} unité(s) au total`}
          />
          <VitalTile
            icon={<Warehouse className="h-3.5 w-3.5" />}
            label="Dépôts concernés"
            value={String(warehouseAggregates.length)}
            hint="Répartition du stock entré par dépôt"
          />
          <VitalTile
            icon={<Coins className="h-3.5 w-3.5" />}
            label="Montant total"
            value={formatPrice(totalAmount)}
            hint="Valeur totale des produits importés"
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Entry metadata */}
          <div className="rounded-xl border border-border/70 bg-background p-5">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
              <Info className="h-4 w-4 text-primary" />
              Informations de l'entrée
            </h3>
            <div className="divide-y divide-border/60">
              <DetailRow
                icon={<ClipboardList className="h-3.5 w-3.5 text-muted-foreground" />}
                label="N° entrée"
                value={`#${importData.id}`}
              />
              <DetailRow
                icon={<CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Date"
                value={formatDate(importData.date)}
              />
              <DetailRow
                icon={<User className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Fournisseur"
                value={importData.supplier?.name ?? "Non renseigné"}
              />
              <DetailRow
                icon={<Factory className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Fabricant"
                value={importData.manufacturer?.name ?? "Non renseigné"}
              />
              <DetailRow
                icon={<User className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Magasinier"
                value={accountLabel}
              />
              <DetailRow
                icon={<ClipboardList className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Observation"
                value={importData.observation || "Aucune observation"}
              />
              <DetailRow
                icon={<CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Dernière modification"
                value={formatDateTime(importData.updatedAt)}
              />
            </div>
          </div>

          {/* Stock per warehouse (aggregated over every imported product) */}
          <div className="rounded-xl border border-border/70 bg-background p-5">
            <div className="mb-2 flex items-center justify-between gap-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Warehouse className="h-4 w-4 text-primary" />
                Stock par dépôt
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                {warehouseAggregates.length} dépôt
                {warehouseAggregates.length > 1 ? "s" : ""}
              </span>
            </div>

            {warehouseAggregates.length > 0 ? (
              <div className="space-y-2.5 pt-2">
                {warehouseAggregates.map((warehouse) => (
                  <div
                    key={warehouse.key}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-card px-3.5 py-3 shadow-sm"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Building2 className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {warehouse.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {warehouse.entries.length} produit
                          {warehouse.entries.length > 1 ? "s" : ""}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-sm font-semibold text-foreground">
                      {formatNumber(warehouse.totalStock)} unité
                      {warehouse.totalStock > 1 ? "s" : ""}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-2 flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-8 text-center">
                <Warehouse className="mb-2 h-7 w-7 text-muted-foreground/50" />
                <p className="text-sm text-muted-foreground">
                  Aucun stock réparti par dépôt.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Products tab (per-product card with per-warehouse stock breakdown)
// ─────────────────────────────────────────────────────────────────────────────

function ImportProductsTab({ importData }: { importData: ImportResponse }) {
  const items = importData.importItems ?? [];
  const totalQuantity = getTotalQuantity(items);
  const totalAmount = getTotalAmount(items);

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card py-12 text-center shadow-sm">
        <Package className="mb-2 h-8 w-8 text-muted-foreground/50" />
        <p className="text-sm text-muted-foreground">
          Aucun produit associé à cette entrée.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Summary strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <VitalTile
          icon={<Package className="h-3.5 w-3.5" />}
          label="Produits"
          value={String(items.length)}
        />
        <VitalTile
          icon={<Boxes className="h-3.5 w-3.5" />}
          label="Quantité totale"
          value={`${formatNumber(totalQuantity)} unité${totalQuantity > 1 ? "s" : ""}`}
        />
        <VitalTile
          icon={<Coins className="h-3.5 w-3.5" />}
          label="Montant total"
          value={formatPrice(totalAmount)}
        />
      </div>

      <div className="space-y-3">
        {items.map((item) => {
          const stocks = item.warehouseStocks ?? [];
          const totalStock = getImportItemTotalStock(item);
          const unitPrice = Number(item.unitPrice ?? 0);

          return (
            <div
              key={item.id}
              className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"
            >
              <div className="flex flex-col gap-3 border-b border-border/70 bg-muted/20 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Package className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {item.product?.name ?? "Produit"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatPrice(unitPrice)} / unité · {stocks.length} dépôt
                      {stocks.length > 1 ? "s" : ""}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-6 sm:text-right">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Quantité
                    </p>
                    <p className="text-sm font-semibold text-foreground">
                      {formatNumber(totalStock)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Total
                    </p>
                    <p className="text-sm font-semibold text-foreground">
                      {formatPrice(totalStock * unitPrice)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4">
                <p className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  <Warehouse className="h-3.5 w-3.5 text-primary" />
                  Stock entré par dépôt
                </p>

                {stocks.length === 0 ? (
                  <p className="text-sm italic text-muted-foreground">
                    Aucun dépôt associé à ce produit.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {stocks.map((entry, index) => (
                      <div
                        key={entry.id ?? `${entry.warehouseId}-${index}`}
                        className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/30 px-3 py-2"
                      >
                        <span className="flex min-w-0 items-center gap-2 text-sm text-foreground">
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-primary" />
                          <span className="truncate">
                            {entry.warehouse?.name ?? "Dépôt"}
                          </span>
                        </span>
                        <span className="shrink-0 text-sm font-semibold text-foreground">
                          {formatNumber(Number(entry.enteredStock ?? 0))}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Documents tab
// ─────────────────────────────────────────────────────────────────────────────

function ImportDocumentsTab({ importData }: { importData: ImportResponse }) {
  const documents = [
    { label: "Bon de commande", path: importData.bonDeCommande },
    { label: "Bon de livraison", path: importData.bonDeLivraison },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {documents.map((document) => {
        const fileName = getFileName(document.path);
        return (
          <div
            key={document.label}
            className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"
          >
            <div className="flex items-center gap-2 border-b border-border/70 bg-muted/30 px-5 py-4">
              <FileText className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-semibold text-foreground">
                {document.label}
              </h3>
            </div>
            <div className="p-5">
              {document.path && fileName ? (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-background px-3.5 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <FileDown className="h-4 w-4" />
                    </div>
                    <span className="truncate text-sm font-medium text-foreground">
                      {fileName}
                    </span>
                  </div>
                  <a
                    href={`${base_url}/uploads/${document.path}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary hover:underline"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Ouvrir
                  </a>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-6 text-center">
                  <FileText className="mb-2 h-6 w-6 text-muted-foreground/50" />
                  <p className="text-sm text-muted-foreground">
                    Aucun fichier joint
                  </p>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main view (shared by the pending and confirmed import details pages)
// ─────────────────────────────────────────────────────────────────────────────

type DetailsTab = "informations" | "produits" | "documents";

export interface ImportDetailsViewProps {
  importData: ImportResponse;
  /** Label of the back button, e.g. "Retour aux entrées en attente". */
  backLabel: string;
  /** Breadcrumb shown above the page title. */
  breadcrumb: string;
  onBack: () => void;
  /** Action buttons (confirm / delete) rendered in the page header. */
  actions?: ReactNode;
  error?: string | null;
}

export function ImportDetailsView({
  importData,
  backLabel,
  breadcrumb,
  onBack,
  actions,
  error,
}: ImportDetailsViewProps) {
  const [activeTab, setActiveTab] = useState<DetailsTab>("informations");

  const items = importData.importItems ?? [];
  const totalQuantity = getTotalQuantity(items);
  const status = getStatusMeta(importData.confirmed);

  const tabTriggerClass =
    "gap-2 rounded-lg py-2 text-xs font-medium data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm sm:text-sm";

  return (
    <div className="w-full">
      {/* ── Back button ─────────────────────────────────── */}
      <div className="mb-6 flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={onBack}
          className="-ml-3 gap-2 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          {backLabel}
        </Button>
      </div>

      {/* ── Header ──────────────────────────────────────── */}
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
            <PackageCheck className="h-7 w-7" />
          </div>
          <div className="min-w-0">
            <p className="mb-0.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {breadcrumb}
            </p>
            <h1 className="truncate text-3xl font-bold tracking-tight text-foreground">
              Entrée #{importData.id}
            </h1>
            <p className="mt-1 text-muted-foreground">
              {importData.confirmed
                ? "Détails de l'entrée confirmée"
                : "Détails de l'entrée en attente"}{" "}
              · {items.length} produit{items.length > 1 ? "s" : ""}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:flex-col lg:items-end">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground shadow-sm">
              <Boxes className="h-3.5 w-3.5 text-primary" />
              {formatNumber(totalQuantity)} unité{totalQuantity > 1 ? "s" : ""}
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium",
                status.className,
              )}
            >
              <span className={cn("h-1.5 w-1.5 rounded-full", status.dot)} />
              {status.label}
            </span>
          </div>

          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
      </div>

      {error && (
        <div className="mb-6">
          <StatusBanner variant="danger" title="Erreur" description={error} />
        </div>
      )}

      {/* ── Page Tabs ───────────────────────────────────── */}
      <Tabs
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as DetailsTab)}
        className="w-full"
      >
        <TabsList className="grid h-auto w-full max-w-md grid-cols-3 gap-1 rounded-xl bg-muted/70 p-1">
          <TabsTrigger value="informations" className={tabTriggerClass}>
            <Info className="h-4 w-4" />
            Informations
          </TabsTrigger>
          <TabsTrigger value="produits" className={tabTriggerClass}>
            <Boxes className="h-4 w-4" />
            Produits
          </TabsTrigger>
          <TabsTrigger value="documents" className={tabTriggerClass}>
            <FileText className="h-4 w-4" />
            Documents
          </TabsTrigger>
        </TabsList>

        <TabsContent value="informations" className="mt-6">
          <ImportOverview importData={importData} />
        </TabsContent>

        <TabsContent value="produits" className="mt-6">
          <ImportProductsTab importData={importData} />
        </TabsContent>

        <TabsContent value="documents" className="mt-6">
          <ImportDocumentsTab importData={importData} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
