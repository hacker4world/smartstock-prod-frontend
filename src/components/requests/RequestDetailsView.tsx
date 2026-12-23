import { ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusBanner } from "@/components/reusables/status-banner";
import { ProductRequestEntity } from "@/models/request.model";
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
  FileText,
  HardHat,
  Info,
  MessageSquare,
  Package,
  PackageCheck,
  User,
} from "lucide-react";

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function formatNumber(value: number): string {
  const safe = Number(value ?? 0);
  if (!Number.isFinite(safe)) return "0";
  return safe.toLocaleString("fr-FR", { maximumFractionDigits: 0 });
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const parsed = parseISO(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return format(parsed, "dd MMMM yyyy", { locale: fr });
}

function getRequestTotalQuantity(req: ProductRequestEntity): number {
  return (req.requestItems ?? []).reduce(
    (sum, item) => sum + Math.trunc(Number(item.requestedStock ?? 0)),
    0,
  );
}

function getConstructionSiteName(req: ProductRequestEntity): string | null {
  return (req.constructionSite?.name ?? req.constructionSiteName)?.trim() || null;
}

function getRequesterName(req: ProductRequestEntity): string | null {
  if (!req.account) return null;
  const name = `${req.account.firstname} ${req.account.lastname}`.trim();
  return name || null;
}

function getStatusMeta(confirmed: boolean) {
  return confirmed
    ? {
        label: "Demande confirmée",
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
// Presentational primitives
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

// ─────────────────────────────────────────────────────────────────────────────
// Overview
// ─────────────────────────────────────────────────────────────────────────────

function RequestOverview({
  requestData,
  mode,
}: {
  requestData: ProductRequestEntity;
  mode: "pending" | "confirmed";
}) {
  const items = requestData.requestItems ?? [];
  const totalQuantity = getRequestTotalQuantity(requestData);
  const status = getStatusMeta(requestData.confirmed);
  const siteName = getConstructionSiteName(requestData);
  const requesterName = getRequesterName(requestData);
  const hasFiche = Boolean(
    requestData.confirmed && requestData.ficheExpedition,
  );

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
              Données vitales de la demande
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Vue d'ensemble des produits demandés, de la destination et du
              demandeur.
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
            label="Date de la demande"
            value={formatDate(requestData.date)}
          />
          <VitalTile
            icon={<Package className="h-3.5 w-3.5" />}
            label="Produits"
            value={String(items.length)}
            hint={`${items.length} produit${items.length > 1 ? "s" : ""} demandé${items.length > 1 ? "s" : ""}`}
          />
          <VitalTile
            icon={<Boxes className="h-3.5 w-3.5" />}
            label="Quantité totale"
            value={`${formatNumber(totalQuantity)}`}
            hint={`unité${totalQuantity > 1 ? "s" : ""} demandée${totalQuantity > 1 ? "s" : ""}`}
          />
          {mode === "confirmed" ? (
            <VitalTile
              icon={<FileText className="h-3.5 w-3.5" />}
              label="Fiche d'expédition"
              value={hasFiche ? "Disponible" : "Indisponible"}
              hint={
                hasFiche
                  ? requestData.ficheExpedition
                  : "Aucun document joint"
              }
            />
          ) : (
            <VitalTile
              icon={<ClipboardList className="h-3.5 w-3.5" />}
              label="Statut"
              value="En attente"
              hint="À confirmer par le responsable"
            />
          )}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Request metadata */}
          <div className="rounded-xl border border-border/70 bg-background p-5">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
              <Info className="h-4 w-4 text-primary" />
              Informations de la demande
            </h3>
            <div className="divide-y divide-border/60">
              <DetailRow
                icon={<ClipboardList className="h-3.5 w-3.5 text-muted-foreground" />}
                label="N° demande"
                value={`#${requestData.id}`}
              />
              <DetailRow
                icon={<CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Date"
                value={formatDate(requestData.date)}
              />
              <DetailRow
                icon={<ClipboardList className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Statut"
                value={
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
                      status.className,
                    )}
                  >
                    <span className={cn("h-1.5 w-1.5 rounded-full", status.dot)} />
                    {status.label}
                  </span>
                }
              />
              <DetailRow
                icon={<MessageSquare className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Observation"
                value={requestData.observation?.trim() || "Aucune observation"}
              />
            </div>
          </div>

          {/* Destination & requester */}
          <div className="rounded-xl border border-border/70 bg-background p-5">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
              <HardHat className="h-4 w-4 text-primary" />
              Destination & demandeur
            </h3>
            <div className="divide-y divide-border/60">
              <DetailRow
                icon={<HardHat className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Chantier"
                value={siteName ?? "Non défini"}
              />
              <DetailRow
                icon={<User className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Demandeur"
                value={requesterName ?? "Non renseigné"}
              />
              <DetailRow
                icon={<PackageCheck className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Produits demandés"
                value={`${items.length} produit${items.length > 1 ? "s" : ""}`}
              />
              <DetailRow
                icon={<Boxes className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Quantité totale"
                value={`${formatNumber(totalQuantity)} unité${totalQuantity > 1 ? "s" : ""}`}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Products tab
// ─────────────────────────────────────────────────────────────────────────────

function RequestProductsTab({
  requestData,
}: {
  requestData: ProductRequestEntity;
}) {
  const items = requestData.requestItems ?? [];
  const totalQuantity = getRequestTotalQuantity(requestData);

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card py-12 text-center shadow-sm">
        <Package className="mb-2 h-8 w-8 text-muted-foreground/50" />
        <p className="text-sm text-muted-foreground">
          Aucun produit associé à cette demande.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Summary strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <VitalTile
          icon={<Package className="h-3.5 w-3.5" />}
          label="Produits demandés"
          value={String(items.length)}
        />
        <VitalTile
          icon={<Boxes className="h-3.5 w-3.5" />}
          label="Quantité totale"
          value={`${formatNumber(totalQuantity)} unité${totalQuantity > 1 ? "s" : ""}`}
        />
      </div>

      <div className="space-y-3">
        {items.map((item) => {
          const quantity = Math.trunc(Number(item.requestedStock ?? 0));
          return (
            <div
              key={item.id}
              className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"
            >
              <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Package className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {item.product?.name ?? "Produit"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Quantité demandée
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 sm:text-right">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-sm font-semibold text-primary">
                    <Boxes className="h-3.5 w-3.5" />
                    {formatNumber(quantity)} unité
                    {quantity > 1 ? "s" : ""}
                  </span>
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
// Documents tab (confirmed requests only)
// ─────────────────────────────────────────────────────────────────────────────

function RequestDocumentsTab({
  requestData,
}: {
  requestData: ProductRequestEntity;
}) {
  const ficheExpedition = requestData.ficheExpedition;
  const docUrl =
    requestData.confirmed && ficheExpedition
      ? `${base_url}/uploads/demandes/${requestData.id}/${ficheExpedition}`
      : null;

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="flex items-center gap-2 border-b border-border/70 bg-muted/30 px-5 py-4">
        <FileText className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">
          Fiche d'expédition
        </h3>
      </div>
      <div className="p-5">
        {docUrl ? (
          <div className="flex flex-col gap-3 rounded-lg border border-border/70 bg-background px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <FileText className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">
                  {ficheExpedition}
                </p>
                <p className="text-xs text-muted-foreground">
                  Document PDF de la demande confirmée
                </p>
              </div>
            </div>
            <a
              href={docUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              <ExternalLink className="h-4 w-4" />
              Ouvrir le PDF
            </a>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-8 text-center">
            <FileText className="mb-2 h-7 w-7 text-muted-foreground/50" />
            <p className="text-sm text-muted-foreground">
              Aucun document disponible pour le moment.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main view (shared by the pending and confirmed request details pages)
// ─────────────────────────────────────────────────────────────────────────────

type DetailsTab = "informations" | "produits" | "documents";

export interface RequestDetailsViewProps {
  requestData: ProductRequestEntity;
  mode: "pending" | "confirmed";
  /** Label of the back button, e.g. "Retour aux demandes en attente". */
  backLabel: string;
  /** Breadcrumb shown above the page title. */
  breadcrumb: string;
  onBack: () => void;
  /** Action buttons (confirm / delete / convert) rendered in the page header. */
  actions?: ReactNode;
  error?: string | null;
}

export function RequestDetailsView({
  requestData,
  mode,
  backLabel,
  breadcrumb,
  onBack,
  actions,
  error,
}: RequestDetailsViewProps) {
  const [activeTab, setActiveTab] = useState<DetailsTab>("informations");

  const items = requestData.requestItems ?? [];
  const totalQuantity = getRequestTotalQuantity(requestData);
  const status = getStatusMeta(requestData.confirmed);
  const showDocuments = mode === "confirmed";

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
            <ClipboardList className="h-7 w-7" />
          </div>
          <div className="min-w-0">
            <p className="mb-0.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {breadcrumb}
            </p>
            <h1 className="truncate text-3xl font-bold tracking-tight text-foreground">
              Demande #{requestData.id}
            </h1>
            <p className="mt-1 text-muted-foreground">
              {mode === "confirmed"
                ? "Détails de la demande confirmée"
                : "Détails de la demande en attente"}{" "}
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
        <TabsList
          className={cn(
            "grid h-auto w-full gap-1 rounded-xl bg-muted/70 p-1",
            showDocuments ? "max-w-md grid-cols-3" : "max-w-sm grid-cols-2",
          )}
        >
          <TabsTrigger value="informations" className={tabTriggerClass}>
            <Info className="h-4 w-4" />
            Informations
          </TabsTrigger>
          <TabsTrigger value="produits" className={tabTriggerClass}>
            <Boxes className="h-4 w-4" />
            Produits
          </TabsTrigger>
          {showDocuments && (
            <TabsTrigger value="documents" className={tabTriggerClass}>
              <FileText className="h-4 w-4" />
              Documents
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="informations" className="mt-6">
          <RequestOverview requestData={requestData} mode={mode} />
        </TabsContent>

        <TabsContent value="produits" className="mt-6">
          <RequestProductsTab requestData={requestData} />
        </TabsContent>

        {showDocuments && (
          <TabsContent value="documents" className="mt-6">
            <RequestDocumentsTab requestData={requestData} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
