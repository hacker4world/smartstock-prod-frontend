import { ReactNode, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusBanner } from "@/components/reusables/status-banner";
import { ReturnEntity, ReturnItemEntity } from "@/models/return.model";
import { base_url } from "@/services/axios.client";
import { cn } from "@/lib/utils";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import {
  ArrowLeft,
  Boxes,
  CalendarDays,
  ClipboardList,
  ExternalLink,
  FileDown,
  FileText,
  HardHat,
  Info,
  MessageSquare,
  Package,
  RotateCcw,
  Truck,
  User,
} from "lucide-react";

// ─────────────────────────────────────────────────────────────────────────────
// Formatting helpers
// ─────────────────────────────────────────────────────────────────────────────

function formatNumber(value: number, maximumFractionDigits = 0): string {
  const safe = Number(value ?? 0);
  if (!Number.isFinite(safe)) return "0";
  return safe.toLocaleString("fr-FR", { maximumFractionDigits });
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
  const parts = filePath.split("/");
  return parts[parts.length - 1] || null;
}

function getTotalQuantity(items: ReturnItemEntity[]): number {
  return items.reduce((sum, item) => sum + Number(item.returnedStock ?? 0), 0);
}

function getSiteName(returnData: ReturnEntity): string {
  return (
    returnData.constructionSite?.name?.trim() ||
    returnData.constructionSiteName?.trim() ||
    "Non renseigné"
  );
}

function getAccountName(returnData: ReturnEntity): string {
  return returnData.account
    ? `${returnData.account.firstname} ${returnData.account.lastname}`.trim()
    : "Non renseigné";
}

// ─────────────────────────────────────────────────────────────────────────────
// Per-reason aggregation
// ─────────────────────────────────────────────────────────────────────────────

interface ReasonAggregate {
  key: string;
  label: string;
  totalQuantity: number;
  products: number;
}

function aggregateReasons(items: ReturnItemEntity[]): ReasonAggregate[] {
  const map = new Map<string, ReasonAggregate>();

  for (const item of items) {
    const label = item.reason?.trim() || "Non renseigné";
    const key = label.toLowerCase();
    const current = map.get(key) ?? {
      key,
      label,
      totalQuantity: 0,
      products: 0,
    };
    current.totalQuantity += Number(item.returnedStock ?? 0);
    current.products += 1;
    map.set(key, current);
  }

  return Array.from(map.values()).sort(
    (a, b) => b.totalQuantity - a.totalQuantity,
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Presentational primitives (shared visual language with the import details)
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
      <p
        className="mt-2 break-words text-2xl font-semibold tracking-tight text-foreground"
        title={value}
      >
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
        label: "Retour confirmé",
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
// Overview (vital return data + breakdown by reason)
// ─────────────────────────────────────────────────────────────────────────────

function ReturnOverview({ returnData }: { returnData: ReturnEntity }) {
  const items = returnData.returnItems ?? [];
  const status = getStatusMeta(returnData.confirmed);
  const totalQuantity = getTotalQuantity(items);
  const reasonAggregates = useMemo(() => aggregateReasons(items), [items]);
  const siteName = getSiteName(returnData);
  const accountName = getAccountName(returnData);
  const transporterName = returnData.transporterName?.trim();
  const transporterMatricule = returnData.transporterMatricule?.trim();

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
              Données vitales du retour
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Vue d'ensemble des produits retournés, des quantités et de leurs
              motifs.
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
            label="Date du retour"
            value={formatDate(returnData.date)}
            hint={
              returnData.createdAt
                ? `Créé le ${formatDateTime(returnData.createdAt)}`
                : "Date d'enregistrement du retour"
            }
          />
          <VitalTile
            icon={<Boxes className="h-3.5 w-3.5" />}
            label="Produits"
            value={String(items.length)}
            hint={`${formatNumber(totalQuantity)} unité(s) retournée(s)`}
          />
          <VitalTile
            icon={<HardHat className="h-3.5 w-3.5" />}
            label="Chantier"
            value={siteName}
            hint="Chantier concerné par le retour"
          />
          <VitalTile
            icon={<User className="h-3.5 w-3.5" />}
            label="Demandeur"
            value={accountName}
            hint="Compte ayant enregistré le retour"
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Return metadata */}
          <div className="rounded-xl border border-border/70 bg-background p-5">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
              <Info className="h-4 w-4 text-primary" />
              Informations du retour
            </h3>
            <div className="divide-y divide-border/60">
              <DetailRow
                icon={<ClipboardList className="h-3.5 w-3.5 text-muted-foreground" />}
                label="N° retour"
                value={`#${returnData.id}`}
              />
              <DetailRow
                icon={<CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Date"
                value={formatDate(returnData.date)}
              />
              <DetailRow
                icon={<HardHat className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Chantier"
                value={siteName}
              />
              <DetailRow
                icon={<User className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Demandeur"
                value={accountName}
              />
              <DetailRow
                icon={<MessageSquare className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Observation"
                value={returnData.observation || "Aucune observation"}
              />
              {returnData.confirmed && (
                <>
                  <DetailRow
                    icon={<Truck className="h-3.5 w-3.5 text-muted-foreground" />}
                    label="Chauffeur"
                    value={transporterName || "Non renseigné"}
                  />
                  <DetailRow
                    icon={<Truck className="h-3.5 w-3.5 text-muted-foreground" />}
                    label="Matricule"
                    value={transporterMatricule || "Non renseigné"}
                  />
                </>
              )}
              {returnData.updatedAt && (
                <DetailRow
                  icon={<CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />}
                  label="Dernière modification"
                  value={formatDateTime(returnData.updatedAt)}
                />
              )}
            </div>
          </div>

          {/* Return reasons (aggregated over every returned product) */}
          <div className="rounded-xl border border-border/70 bg-background p-5">
            <div className="mb-2 flex items-center justify-between gap-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <MessageSquare className="h-4 w-4 text-primary" />
                Motifs de retour
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                {reasonAggregates.length} motif
                {reasonAggregates.length > 1 ? "s" : ""}
              </span>
            </div>

            {reasonAggregates.length > 0 ? (
              <div className="space-y-2.5 pt-2">
                {reasonAggregates.map((reason) => (
                  <div
                    key={reason.key}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-card px-3.5 py-3 shadow-sm"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <MessageSquare className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p
                          className="truncate text-sm font-medium text-foreground"
                          title={reason.label}
                        >
                          {reason.label}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {reason.products} produit
                          {reason.products > 1 ? "s" : ""}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-sm font-semibold text-foreground">
                      {formatNumber(reason.totalQuantity)} unité
                      {reason.totalQuantity > 1 ? "s" : ""}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-2 flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-8 text-center">
                <MessageSquare className="mb-2 h-7 w-7 text-muted-foreground/50" />
                <p className="text-sm text-muted-foreground">
                  Aucun motif renseigné pour ce retour.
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
// Products tab (per-product card with returned quantity and reason)
// ─────────────────────────────────────────────────────────────────────────────

function ReturnProductsTab({ returnData }: { returnData: ReturnEntity }) {
  const items = returnData.returnItems ?? [];
  const totalQuantity = getTotalQuantity(items);
  const reasonsCount = aggregateReasons(items).length;

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card py-12 text-center shadow-sm">
        <Package className="mb-2 h-8 w-8 text-muted-foreground/50" />
        <p className="text-sm text-muted-foreground">
          Aucun produit associé à ce retour.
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
          icon={<MessageSquare className="h-3.5 w-3.5" />}
          label="Motifs distincts"
          value={String(reasonsCount)}
        />
      </div>

      <div className="space-y-3">
        {items.map((item) => {
          const quantity = Number(item.returnedStock ?? 0);
          const reason = item.reason?.trim();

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
                    <p className="truncate text-xs text-muted-foreground">
                      {reason || "Motif non renseigné"}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-6 sm:text-right">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Quantité
                    </p>
                    <p className="text-sm font-semibold text-foreground">
                      {formatNumber(quantity)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4">
                <p className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  <MessageSquare className="h-3.5 w-3.5 text-primary" />
                  Détails du produit retourné
                </p>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/30 px-3 py-2">
                    <span className="flex min-w-0 items-center gap-2 text-sm text-foreground">
                      <Boxes className="h-3.5 w-3.5 shrink-0 text-primary" />
                      <span className="truncate">Quantité retournée</span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold text-foreground">
                      {formatNumber(quantity)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/30 px-3 py-2">
                    <span className="flex min-w-0 items-center gap-2 text-sm text-foreground">
                      <MessageSquare className="h-3.5 w-3.5 shrink-0 text-primary" />
                      <span className="truncate">Motif</span>
                    </span>
                    <span
                      className="max-w-[55%] shrink-0 truncate text-right text-sm font-semibold text-foreground"
                      title={reason || "Non renseigné"}
                    >
                      {reason || "Non renseigné"}
                    </span>
                  </div>
                </div>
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

function ReturnDocumentsTab({ returnData }: { returnData: ReturnEntity }) {
  const bonRetour = returnData.bonRetour;
  const fileName = getFileName(bonRetour);
  const docUrl = bonRetour
    ? `${base_url}/uploads/retours/${returnData.id}/${bonRetour}`
    : null;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <div className="flex items-center gap-2 border-b border-border/70 bg-muted/30 px-5 py-4">
          <FileText className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">
            Bon de retour
          </h3>
        </div>
        <div className="p-5">
          {returnData.confirmed && docUrl && fileName ? (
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
          ) : (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-6 text-center">
              <FileText className="mb-2 h-6 w-6 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">
                {returnData.confirmed
                  ? "Aucun fichier joint"
                  : "Document disponible après confirmation du retour"}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main view (shared by the pending and confirmed return details pages)
// ─────────────────────────────────────────────────────────────────────────────

type DetailsTab = "informations" | "produits" | "documents";

export interface ReturnDetailsViewProps {
  returnData: ReturnEntity;
  /** Label of the back button, e.g. "Retour aux retours en attente". */
  backLabel: string;
  /** Breadcrumb shown above the page title. */
  breadcrumb: string;
  onBack: () => void;
  /** Action buttons (confirm / delete) rendered in the page header. */
  actions?: ReactNode;
  error?: string | null;
}

export function ReturnDetailsView({
  returnData,
  backLabel,
  breadcrumb,
  onBack,
  actions,
  error,
}: ReturnDetailsViewProps) {
  const [activeTab, setActiveTab] = useState<DetailsTab>("informations");

  const items = returnData.returnItems ?? [];
  const totalQuantity = getTotalQuantity(items);
  const status = getStatusMeta(returnData.confirmed);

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
            <RotateCcw className="h-7 w-7" />
          </div>
          <div className="min-w-0">
            <p className="mb-0.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {breadcrumb}
            </p>
            <h1 className="truncate text-3xl font-bold tracking-tight text-foreground">
              Retour #{returnData.id}
            </h1>
            <p className="mt-1 text-muted-foreground">
              {returnData.confirmed
                ? "Détails du retour confirmé"
                : "Détails du retour en attente"}{" "}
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
          <ReturnOverview returnData={returnData} />
        </TabsContent>

        <TabsContent value="produits" className="mt-6">
          <ReturnProductsTab returnData={returnData} />
        </TabsContent>

        <TabsContent value="documents" className="mt-6">
          <ReturnDocumentsTab returnData={returnData} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
