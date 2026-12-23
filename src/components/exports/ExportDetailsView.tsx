import { ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusBanner } from "@/components/reusables/status-banner";
import {
  EXPORT_TYPE_BADGE_CLASSES,
  EXPORT_TYPE_ICONS,
  EXPORT_TYPE_LABELS,
  ExportEntity,
  ExportType,
  computeExportLineTotals,
  getProductTvaRate,
} from "@/models/export.model";
import { base_url } from "@/services/axios.client";
import { cn } from "@/lib/utils";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import {
  ArrowLeft,
  ArrowUpRight,
  Boxes,
  Building2,
  CalendarDays,
  ClipboardList,
  Coins,
  ExternalLink,
  FileBadge,
  FileDown,
  FileText,
  HardHat,
  IdCard,
  Info,
  MapPin,
  Package,
  PackageCheck,
  PackageMinus,
  Truck,
  User,
  UserCircle,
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

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const parsed = parseISO(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return format(parsed, "dd MMMM yyyy", { locale: fr });
}

function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const parsed = parseISO(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return format(parsed, "dd MMMM yyyy 'à' HH:mm", { locale: fr });
}

function getFileName(filePath: string | null | undefined): string | null {
  if (!filePath) return null;
  const parts = filePath.split(/[\\/]/);
  return parts[parts.length - 1] || null;
}

function getTotalQuantity(items: ExportEntity["exportItems"]): number {
  return (items ?? []).reduce(
    (sum, item) => sum + Number(item.exitedStock ?? 0),
    0,
  );
}

function getExportTotals(items: ExportEntity["exportItems"]): {
  totalWithoutTva: number;
  totalWithTva: number;
} {
  return (items ?? []).reduce(
    (acc, item) => {
      const tvaRate = getProductTvaRate(item.product);
      const { totalWithoutTva, totalWithTva } = computeExportLineTotals(
        Number(item.exitedStock ?? 0),
        Number(item.unitPrice ?? 0),
        tvaRate,
      );
      return {
        totalWithoutTva: acc.totalWithoutTva + totalWithoutTva,
        totalWithTva: acc.totalWithTva + totalWithTva,
      };
    },
    { totalWithoutTva: 0, totalWithTva: 0 },
  );
}

function getExportDestinationName(exp: ExportEntity): string {
  switch (exp.exportType) {
    case ExportType.TO_WAREHOUSE:
      return exp.warehouse?.name?.trim() || "Non renseigné";
    case ExportType.TO_CONSTRUCTION_SITE:
      return (
        (exp.constructionSite?.name ?? exp.constructionSiteName)?.trim() ||
        "Non renseigné"
      );
    case ExportType.EXTERNAL:
      return exp.entrepriseName?.trim() || "Non renseignée";
    default:
      return "Non renseignée";
  }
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
        label: "Sortie confirmée",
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

function ExportTypeBadge({ exportType }: { exportType: ExportType | null }) {
  if (!exportType) return null;
  const Icon = EXPORT_TYPE_ICONS[exportType];
  return (
    <Badge
      variant="outline"
      className={cn(
        "inline-flex items-center font-medium",
        EXPORT_TYPE_BADGE_CLASSES[exportType],
      )}
    >
      <Icon className="h-4 w-4" />
      {EXPORT_TYPE_LABELS[exportType]}
    </Badge>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Overview (vital entry data + destination summary)
// ─────────────────────────────────────────────────────────────────────────────

function ExportOverview({ exportData }: { exportData: ExportEntity }) {
  const items = exportData.exportItems ?? [];
  const status = getStatusMeta(exportData.confirmed);
  const totalQuantity = getTotalQuantity(items);
  const { totalWithoutTva, totalWithTva } = getExportTotals(items);
  const accountLabel = exportData.account
    ? `${exportData.account.firstname} ${exportData.account.lastname}`.trim()
    : "Non renseigné";
  const TypeIcon = exportData.exportType
    ? EXPORT_TYPE_ICONS[exportData.exportType]
    : MapPin;
  const typeLabel = exportData.exportType
    ? EXPORT_TYPE_LABELS[exportData.exportType]
    : "Type non défini";
  const destination = getExportDestinationName(exportData);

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
              Données vitales de la sortie
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Vue d'ensemble des produits sortis, des quantités et de la
              destination.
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
            label="Date de la sortie"
            value={formatDate(exportData.date)}
            hint={`Créée le ${formatDateTime(exportData.createdAt)}`}
          />
          <VitalTile
            icon={<Boxes className="h-3.5 w-3.5" />}
            label="Produits"
            value={String(items.length)}
            hint={`${formatNumber(totalQuantity)} unité(s) au total`}
          />
          <VitalTile
            icon={<Package className="h-3.5 w-3.5" />}
            label="Quantité sortie"
            value={formatNumber(totalQuantity)}
            hint="Unités sorties du stock"
          />
          <VitalTile
            icon={<Coins className="h-3.5 w-3.5" />}
            label="Montant total (TTC)"
            value={formatPrice(totalWithTva)}
            hint={`Sans TVA : ${formatPrice(totalWithoutTva)}`}
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Export metadata */}
          <div className="rounded-xl border border-border/70 bg-background p-5">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
              <Info className="h-4 w-4 text-primary" />
              Informations de la sortie
            </h3>
            <div className="divide-y divide-border/60">
              <DetailRow
                icon={<ClipboardList className="h-3.5 w-3.5 text-muted-foreground" />}
                label="N° sortie"
                value={`#${exportData.id}`}
              />
              <DetailRow
                icon={<CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Date"
                value={formatDate(exportData.date)}
              />
              <DetailRow
                icon={<ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Type de sortie"
                value={
                  exportData.exportType ? (
                    <ExportTypeBadge exportType={exportData.exportType} />
                  ) : (
                    "Non défini"
                  )
                }
              />
              <DetailRow
                icon={<User className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Magasinier"
                value={accountLabel}
              />
              <DetailRow
                icon={<Truck className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Méthode d'expédition"
                value={exportData.shippingMethod?.trim() || "Non renseignée"}
              />
              <DetailRow
                icon={<ClipboardList className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Observation"
                value={exportData.observation || "Aucune observation"}
              />
              <DetailRow
                icon={<CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Dernière modification"
                value={formatDateTime(exportData.updatedAt)}
              />
            </div>
          </div>

          {/* Destination summary */}
          <div className="rounded-xl border border-border/70 bg-background p-5">
            <div className="mb-2 flex items-center justify-between gap-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <MapPin className="h-4 w-4 text-primary" />
                Résumé de la destination
              </h3>
              <span className="inline-flex items-center rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                {typeLabel}
              </span>
            </div>

            <div className="mb-3 flex items-center gap-3 rounded-lg border border-border/70 bg-card px-3.5 py-3 shadow-sm">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <TypeIcon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  {exportData.exportType === ExportType.TO_WAREHOUSE
                    ? "Dépôt de destination"
                    : exportData.exportType === ExportType.TO_CONSTRUCTION_SITE
                      ? "Chantier de destination"
                      : exportData.exportType === ExportType.EXTERNAL
                        ? "Entreprise cliente"
                        : "Destination"}
                </p>
                <p className="truncate text-sm font-semibold text-foreground">
                  {destination}
                </p>
              </div>
            </div>

            {exportData.exportType === ExportType.EXTERNAL ? (
              <div className="divide-y divide-border/60">
                <DetailRow
                  icon={<Building2 className="h-3.5 w-3.5 text-muted-foreground" />}
                  label="Entreprise"
                  value={exportData.entrepriseName || "Non renseignée"}
                />
                <DetailRow
                  icon={<MapPin className="h-3.5 w-3.5 text-muted-foreground" />}
                  label="Adresse"
                  value={exportData.address || "Non renseignée"}
                />
                <DetailRow
                  icon={<FileBadge className="h-3.5 w-3.5 text-muted-foreground" />}
                  label="Matricule voiture"
                  value={exportData.matriculeFiscale || "Non renseignée"}
                />
                <DetailRow
                  icon={<UserCircle className="h-3.5 w-3.5 text-muted-foreground" />}
                  label="Client"
                  value={exportData.clientName || "Non renseigné"}
                />
                <DetailRow
                  icon={<Truck className="h-3.5 w-3.5 text-muted-foreground" />}
                  label="Chauffeur"
                  value={
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
                        exportData.withTransporter
                          ? "border-green-200 bg-green-50 text-green-700 dark:border-green-900/40 dark:bg-green-950/30 dark:text-green-400"
                          : "border-border bg-muted text-muted-foreground",
                      )}
                    >
                      {exportData.withTransporter ? "Avec" : "Sans"}
                    </span>
                  }
                />
                {exportData.withTransporter && (
                  <>
                    <DetailRow
                      icon={<User className="h-3.5 w-3.5 text-muted-foreground" />}
                      label="Nom du chauffeur"
                      value={exportData.transporterName || "Non renseigné"}
                    />
                    <DetailRow
                      icon={<IdCard className="h-3.5 w-3.5 text-muted-foreground" />}
                      label="Matricule du chauffeur"
                      value={exportData.transporterMatricule || "Non renseignée"}
                    />
                  </>
                )}
              </div>
            ) : (
              <div className="divide-y divide-border/60">
                {exportData.exportType === ExportType.TO_WAREHOUSE && (
                  <DetailRow
                    icon={<Warehouse className="h-3.5 w-3.5 text-muted-foreground" />}
                    label="Dépôt source"
                    value={exportData.fromWarehouse?.name || "Non renseigné"}
                  />
                )}
                <DetailRow
                  icon={
                    exportData.exportType === ExportType.TO_WAREHOUSE ? (
                      <Warehouse className="h-3.5 w-3.5 text-muted-foreground" />
                    ) : (
                      <HardHat className="h-3.5 w-3.5 text-muted-foreground" />
                    )
                  }
                  label={
                    exportData.exportType === ExportType.TO_WAREHOUSE
                      ? "Dépôt de destination"
                      : "Chantier"
                  }
                  value={destination}
                />
                <DetailRow
                  icon={<Boxes className="h-3.5 w-3.5 text-muted-foreground" />}
                  label="Produits concernés"
                  value={`${items.length} produit${items.length > 1 ? "s" : ""}`}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Destination tab (type-specific destination details)
// ─────────────────────────────────────────────────────────────────────────────

function ExportDestinationTab({ exportData }: { exportData: ExportEntity }) {
  const typeLabel = exportData.exportType
    ? EXPORT_TYPE_LABELS[exportData.exportType]
    : "Type non défini";

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="flex flex-col gap-3 border-b border-border/70 bg-muted/30 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
            <MapPin className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Destination de la sortie
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Informations spécifiques au type de sortie sélectionné.
            </p>
          </div>
        </div>
        <span className="inline-flex w-fit items-center rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-foreground shadow-sm">
          {typeLabel}
        </span>
      </div>

      <div className="p-6">
        {/* TO_WAREHOUSE */}
        {exportData.exportType === ExportType.TO_WAREHOUSE && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-border/70 bg-background p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 ring-1 ring-blue-500/20 dark:text-blue-400">
                  <Warehouse className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Dépôt source
                  </p>
                  <p className="truncate text-base font-semibold text-foreground">
                    {exportData.fromWarehouse?.name ?? "Non renseigné"}
                  </p>
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-border/70 bg-background p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 ring-1 ring-blue-500/20 dark:text-blue-400">
                  <Warehouse className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Dépôt de destination
                  </p>
                  <p className="truncate text-base font-semibold text-foreground">
                    {exportData.warehouse?.name ?? "Non renseigné"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TO_CONSTRUCTION_SITE */}
        {exportData.exportType === ExportType.TO_CONSTRUCTION_SITE && (
          <div className="rounded-xl border border-border/70 bg-background p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 ring-1 ring-amber-500/20 dark:text-amber-400">
                <HardHat className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Chantier de destination
                </p>
                <p className="truncate text-base font-semibold text-foreground">
                  {exportData.constructionSite?.name ??
                    exportData.constructionSiteName ??
                    "Non renseigné"}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* EXTERNAL */}
        {exportData.exportType === ExportType.EXTERNAL && (
          <div className="space-y-5">
            <div className="flex items-center gap-3 rounded-xl border border-border/70 bg-background p-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 ring-1 ring-emerald-500/20 dark:text-emerald-400">
                <ArrowUpRight className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Entreprise cliente
                </p>
                <p className="truncate text-base font-semibold text-foreground">
                  {exportData.entrepriseName || "Non renseignée"}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {/* Client & company details */}
              <div className="rounded-xl border border-border/70 bg-background p-5">
                <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Building2 className="h-4 w-4 text-primary" />
                  Informations client
                </h3>
                <div className="divide-y divide-border/60">
                  <DetailRow
                    icon={<Building2 className="h-3.5 w-3.5 text-muted-foreground" />}
                    label="Nom de l'entreprise"
                    value={exportData.entrepriseName || "Non renseigné"}
                  />
                  <DetailRow
                    icon={<MapPin className="h-3.5 w-3.5 text-muted-foreground" />}
                    label="Adresse"
                    value={exportData.address || "Non renseignée"}
                  />
                  <DetailRow
                    icon={<FileBadge className="h-3.5 w-3.5 text-muted-foreground" />}
                    label="Matricule voiture"
                    value={exportData.matriculeFiscale || "Non renseignée"}
                  />
                  <DetailRow
                    icon={<UserCircle className="h-3.5 w-3.5 text-muted-foreground" />}
                    label="Nom du client"
                    value={exportData.clientName || "Non renseigné"}
                  />
                </div>
              </div>

              {/* Transporter details */}
              <div className="rounded-xl border border-border/70 bg-background p-5">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Truck className="h-4 w-4 text-primary" />
                    Chauffeur
                  </h3>
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
                      exportData.withTransporter
                        ? "border-green-200 bg-green-50 text-green-700 dark:border-green-900/40 dark:bg-green-950/30 dark:text-green-400"
                        : "border-border bg-muted text-muted-foreground",
                    )}
                  >
                    {exportData.withTransporter ? "Avec chauffeur" : "Sans chauffeur"}
                  </span>
                </div>

                {exportData.withTransporter ? (
                  <div className="divide-y divide-border/60">
                    <DetailRow
                      icon={<User className="h-3.5 w-3.5 text-muted-foreground" />}
                      label="Nom du chauffeur"
                      value={exportData.transporterName || "Non renseigné"}
                    />
                    <DetailRow
                      icon={<IdCard className="h-3.5 w-3.5 text-muted-foreground" />}
                      label="Matricule du chauffeur"
                      value={exportData.transporterMatricule || "Non renseignée"}
                    />
                  </div>
                ) : (
                  <div className="mt-2 flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-6 text-center">
                    <Truck className="mb-2 h-6 w-6 text-muted-foreground/50" />
                    <p className="text-sm text-muted-foreground">
                      Aucun chauffeur associé à cette sortie.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Products tab (per-product card with quantity, unit price and total)
// ─────────────────────────────────────────────────────────────────────────────

function ExportProductsTab({ exportData }: { exportData: ExportEntity }) {
  const items = exportData.exportItems ?? [];
  const totalQuantity = getTotalQuantity(items);
  const { totalWithoutTva, totalWithTva } = getExportTotals(items);

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card py-12 text-center shadow-sm">
        <Package className="mb-2 h-8 w-8 text-muted-foreground/50" />
        <p className="text-sm text-muted-foreground">
          Aucun produit associé à cette sortie.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Summary strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
          label="Total sans TVA"
          value={formatPrice(totalWithoutTva)}
        />
        <VitalTile
          icon={<Coins className="h-3.5 w-3.5" />}
          label="Total avec TVA"
          value={formatPrice(totalWithTva)}
        />
      </div>

      <div className="space-y-3">
        {items.map((item) => {
          const quantity = Number(item.exitedStock ?? 0);
          const unitPrice = Number(item.unitPrice ?? 0);
          const tvaRate = getProductTvaRate(item.product);
          const {
            totalWithoutTva: lineTotalWithoutTva,
            totalWithTva: lineTotalWithTva,
          } = computeExportLineTotals(quantity, unitPrice, tvaRate);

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
                      {formatPrice(unitPrice)} / unité
                      {tvaRate > 0 ? ` · TVA ${tvaRate}%` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-6 sm:text-right">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Quantité
                    </p>
                    <p className="text-sm font-semibold text-foreground">
                      {formatNumber(quantity)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Total sans TVA
                    </p>
                    <p className="text-sm font-semibold text-foreground">
                      {formatPrice(lineTotalWithoutTva)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Total avec TVA
                    </p>
                    <p className="text-sm font-semibold text-primary">
                      {formatPrice(lineTotalWithTva)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/30 px-3 py-2">
                  <span className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Coins className="h-3.5 w-3.5 text-primary" />
                    Prix unitaire
                  </span>
                  <span className="text-sm font-semibold text-foreground">
                    {formatPrice(unitPrice)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/30 px-3 py-2">
                  <span className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Boxes className="h-3.5 w-3.5 text-primary" />
                    Quantité sortie
                  </span>
                  <span className="text-sm font-semibold text-foreground">
                    {formatNumber(quantity)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/30 px-3 py-2">
                  <span className="flex items-center gap-2 text-sm text-muted-foreground">
                    <PackageCheck className="h-3.5 w-3.5 text-primary" />
                    Total sans TVA
                  </span>
                  <span className="text-sm font-semibold text-foreground">
                    {formatPrice(lineTotalWithoutTva)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/30 px-3 py-2">
                  <span className="flex items-center gap-2 text-sm text-muted-foreground">
                    <PackageCheck className="h-3.5 w-3.5 text-primary" />
                    Total avec TVA{tvaRate > 0 ? ` (${tvaRate}%)` : ""}
                  </span>
                  <span className="text-sm font-semibold text-primary">
                    {formatPrice(lineTotalWithTva)}
                  </span>
                </div>
              </div>

              {(item.warehouseStocks?.length ?? 0) > 0 && (
                <div className="border-t border-border/70 bg-muted/10 px-4 py-3">
                  <p className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    <Warehouse className="h-3.5 w-3.5 text-primary" />
                    Quantité sortie par dépôt
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {item.warehouseStocks!.map((entry, stockIndex) => (
                      <div
                        key={entry.id ?? `${entry.warehouseId}-${stockIndex}`}
                        className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-background px-3 py-2"
                      >
                        <span className="flex min-w-0 items-center gap-2 text-sm text-foreground">
                          <Warehouse className="h-3.5 w-3.5 shrink-0 text-primary" />
                          <span className="truncate">
                            {entry.warehouse?.name ??
                              `Dépôt #${entry.warehouseId ?? "—"}`}
                          </span>
                        </span>
                        <span className="shrink-0 text-sm font-semibold text-foreground">
                          {formatNumber(Number(entry.exitedStock ?? 0))}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(item.warehouseStocks?.length ?? 0) === 0 && (
                <div className="border-t border-border/70 bg-muted/10 px-4 py-3">
                  <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                    <Warehouse className="h-3.5 w-3.5 text-primary" />
                    {exportData.exportType === ExportType.TO_WAREHOUSE
                      ? `Transfert depuis ${exportData.fromWarehouse?.name ?? "le dépôt source"} vers ${exportData.warehouse?.name ?? "le dépôt de destination"}`
                      : "Aucune répartition par dépôt enregistrée pour ce produit."}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Documents tab (fiche d'expédition for confirmed exports)
// ─────────────────────────────────────────────────────────────────────────────

function ExportDocumentsTab({ exportData }: { exportData: ExportEntity }) {
  const ficheExpedition = exportData.ficheExpedition;
  const fileName = getFileName(ficheExpedition);
  const isConfirmed = exportData.confirmed;
  const docUrl =
    isConfirmed && ficheExpedition
      ? `${base_url}/uploads/sorties/${exportData.id}/${ficheExpedition}`
      : null;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <div className="flex items-center gap-2 border-b border-border/70 bg-muted/30 px-5 py-4">
          <FileText className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">
            Fiche d'expédition
          </h3>
        </div>
        <div className="p-5">
          {docUrl && fileName ? (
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
                href={docUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary hover:underline"
              >
                <ExternalLink className="h-4 w-4" />
                Ouvrir
              </a>
            </div>
          ) : isConfirmed ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-6 text-center">
              <FileText className="mb-2 h-6 w-6 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">
                Aucune fiche d'expédition disponible
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-6 text-center">
              <FileText className="mb-2 h-6 w-6 text-muted-foreground/50" />
              <p className="max-w-xs text-sm text-muted-foreground">
                La fiche d'expédition sera générée après la confirmation de la
                sortie.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main view (shared by the pending and confirmed export details pages)
// ─────────────────────────────────────────────────────────────────────────────

type DetailsTab = "informations" | "destination" | "produits" | "documents";

export interface ExportDetailsViewProps {
  exportData: ExportEntity;
  /** Label of the back button, e.g. "Retour aux sorties en attente". */
  backLabel: string;
  /** Breadcrumb shown above the page title. */
  breadcrumb: string;
  onBack: () => void;
  /** Action buttons (confirm / delete) rendered in the page header. */
  actions?: ReactNode;
  error?: string | null;
}

export function ExportDetailsView({
  exportData,
  backLabel,
  breadcrumb,
  onBack,
  actions,
  error,
}: ExportDetailsViewProps) {
  const [activeTab, setActiveTab] = useState<DetailsTab>("informations");

  const items = exportData.exportItems ?? [];
  const totalQuantity = getTotalQuantity(items);
  const status = getStatusMeta(exportData.confirmed);
  const StatusIcon = exportData.confirmed ? PackageCheck : PackageMinus;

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
            <StatusIcon className="h-7 w-7" />
          </div>
          <div className="min-w-0">
            <p className="mb-0.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {breadcrumb}
            </p>
            <h1 className="truncate text-3xl font-bold tracking-tight text-foreground">
              Sortie #{exportData.id}
            </h1>
            <p className="mt-1 text-muted-foreground">
              {exportData.confirmed
                ? "Détails de la sortie confirmée"
                : "Détails de la sortie en attente"}{" "}
              · {items.length} produit{items.length > 1 ? "s" : ""}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:flex-col lg:items-end">
          <div className="flex flex-wrap items-center gap-2">
            {exportData.exportType && (
              <ExportTypeBadge exportType={exportData.exportType} />
            )}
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
        <TabsList className="grid h-auto w-full max-w-2xl grid-cols-2 gap-1 rounded-xl bg-muted/70 p-1 sm:grid-cols-4">
          <TabsTrigger value="informations" className={tabTriggerClass}>
            <Info className="h-4 w-4" />
            Informations
          </TabsTrigger>
          <TabsTrigger value="destination" className={tabTriggerClass}>
            <MapPin className="h-4 w-4" />
            Destination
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
          <ExportOverview exportData={exportData} />
        </TabsContent>

        <TabsContent value="destination" className="mt-6">
          <ExportDestinationTab exportData={exportData} />
        </TabsContent>

        <TabsContent value="produits" className="mt-6">
          <ExportProductsTab exportData={exportData} />
        </TabsContent>

        <TabsContent value="documents" className="mt-6">
          <ExportDocumentsTab exportData={exportData} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
