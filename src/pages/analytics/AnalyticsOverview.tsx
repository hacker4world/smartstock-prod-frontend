import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { isAxiosError } from "axios";
import { format, isValid, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Clock,
  KeyRound,
  LayoutDashboard,
  ListChecks,
  Loader2,
  PackageCheck,
  PackageMinus,
  PackagePlus,
  PackageX,
  RefreshCw,
  RotateCcw,
  ShoppingCart,
  TrendingDown,
  Truck,
  UserPlus,
  Warehouse,
  type LucideIcon,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { StatusBanner } from "@/components/reusables/status-banner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNotificationDate } from "@/lib/notificationDate";
import { cn } from "@/lib/utils";
import type {
  AnalyticsAdminQueueKey,
  AnalyticsAdminQueueSummary,
  AnalyticsInventoryCorrectionSummary,
  AnalyticsOperationKey,
  AnalyticsOverviewResponse,
  AnalyticsPendingOperationSummary,
  AnalyticsRecentItem,
  AnalyticsRecentKind,
  AnalyticsStockAlertSummary,
  AnalyticsUpcomingItem,
} from "@/models/analytics.model";
import { PermissionName } from "@/models/permissions.enum";
import { getAnalyticsOverview } from "@/services/analytics.service";
import { useAuthStore } from "@/store/authStore";

interface OverviewThresholds {
  attentionDays: number;
  criticalDays: number;
}

const DEFAULT_THRESHOLDS: OverviewThresholds = {
  attentionDays: 2,
  criticalDays: 5,
};

type OperationConfig = {
  label: string;
  icon: LucideIcon;
  permission: PermissionName;
};

const OPERATION_CONFIG: Record<AnalyticsOperationKey, OperationConfig> = {
  imports: {
    label: "Entrées",
    icon: Warehouse,
    permission: PermissionName.ACCESS_IMPORTS_PAGE,
  },
  exports: {
    label: "Sorties",
    icon: Truck,
    permission: PermissionName.ACCESS_EXPORTS_PAGE,
  },
  articleRequests: {
    label: "Demandes d’articles",
    icon: ClipboardList,
    permission: PermissionName.ACCESS_PENDING_REQUESTS_PAGE,
  },
  purchaseRequests: {
    label: "Demandes d’achat",
    icon: ShoppingCart,
    permission: PermissionName.ACCESS_PENDING_PURCHASE_REQUESTS_PAGE,
  },
  returns: {
    label: "Retours d’articles",
    icon: RotateCcw,
    permission: PermissionName.ACCESS_RETURNS_PAGE,
  },
};

type AdminQueueConfig = {
  label: string;
  icon: LucideIcon;
  permission: PermissionName;
};

const ADMIN_QUEUE_CONFIG: Record<AnalyticsAdminQueueKey, AdminQueueConfig> = {
  pendingAccounts: {
    label: "Comptes en attente",
    icon: UserPlus,
    permission: PermissionName.ACCESS_PENDING_ACCOUNTS_PAGE,
  },
  passwordResets: {
    label: "Demandes de réinitialisation",
    icon: KeyRound,
    permission: PermissionName.ACCESS_PASSWORD_RESET_REQUESTS_PAGE,
  },
};

type RecentConfig = {
  icon: LucideIcon;
  iconClass: string;
  iconBg: string;
};

const RECENT_CONFIG: Record<AnalyticsRecentKind, RecentConfig> = {
  "import-created": {
    icon: PackagePlus,
    iconClass: "text-emerald-600 dark:text-emerald-400",
    iconBg: "bg-emerald-500/10",
  },
  "import-confirmed": {
    icon: PackageCheck,
    iconClass: "text-emerald-600 dark:text-emerald-400",
    iconBg: "bg-emerald-500/10",
  },
  "export-created": {
    icon: PackageMinus,
    iconClass: "text-orange-600 dark:text-orange-400",
    iconBg: "bg-orange-500/10",
  },
  "export-confirmed": {
    icon: PackageCheck,
    iconClass: "text-orange-600 dark:text-orange-400",
    iconBg: "bg-orange-500/10",
  },
  "article-request-created": {
    icon: ClipboardList,
    iconClass: "text-indigo-600 dark:text-indigo-400",
    iconBg: "bg-indigo-500/10",
  },
  "article-request-confirmed": {
    icon: ClipboardCheck,
    iconClass: "text-indigo-600 dark:text-indigo-400",
    iconBg: "bg-indigo-500/10",
  },
  "purchase-request-created": {
    icon: ShoppingCart,
    iconClass: "text-cyan-600 dark:text-cyan-400",
    iconBg: "bg-cyan-500/10",
  },
  "purchase-request-confirmed": {
    icon: PackageCheck,
    iconClass: "text-cyan-600 dark:text-cyan-400",
    iconBg: "bg-cyan-500/10",
  },
  "return-created": {
    icon: RotateCcw,
    iconClass: "text-violet-600 dark:text-violet-400",
    iconBg: "bg-violet-500/10",
  },
  "return-confirmed": {
    icon: PackageCheck,
    iconClass: "text-violet-600 dark:text-violet-400",
    iconBg: "bg-violet-500/10",
  },
  "inventory-correction-completed": {
    icon: ClipboardCheck,
    iconClass: "text-teal-600 dark:text-teal-400",
    iconBg: "bg-teal-500/10",
  },
  notification: {
    icon: Bell,
    iconClass: "text-sky-600 dark:text-sky-400",
    iconBg: "bg-sky-500/10",
  },
};

type AgeSeverity = "normal" | "attention" | "critical";

const AGE_BADGE_STYLES: Record<AgeSeverity, string> = {
  normal: "border-border bg-muted/60 text-muted-foreground",
  attention:
    "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  critical:
    "border-destructive/30 bg-destructive/10 text-destructive",
};

function getAgeSeverity(
  ageDays: number | null | undefined,
  thresholds: OverviewThresholds,
): AgeSeverity {
  if (ageDays == null) return "normal";
  if (ageDays >= thresholds.criticalDays) return "critical";
  if (ageDays >= thresholds.attentionDays) return "attention";
  return "normal";
}

function formatAgeDays(ageDays: number | null | undefined): string {
  if (ageDays == null) return "";
  if (ageDays <= 0) return "moins d’un jour";
  return `${ageDays} jour${ageDays > 1 ? "s" : ""}`;
}

function formatQuantity(value: number): string {
  const safe = Number(value ?? 0);
  if (!Number.isFinite(safe)) return "0";
  return safe.toLocaleString("fr-FR", { maximumFractionDigits: 2 });
}

function parseDateOnly(value: string): Date | null {
  if (!value) return null;
  const parsed = parseISO(value);
  return isValid(parsed) ? parsed : null;
}

function toLocalDateKey(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

function formatUpcomingDate(value: string): string {
  const parsed = parseDateOnly(value);
  if (!parsed) return value;
  const today = toLocalDateKey(new Date());
  if (toLocalDateKey(parsed) === today) return "Aujourd’hui";
  return format(parsed, "EEE d MMM", { locale: fr });
}

function getOverviewErrorMessage(err: unknown): string {
  if (isAxiosError(err)) {
    const message = (err.response?.data as { message?: string | string[] })
      ?.message;
    if (Array.isArray(message)) return message.join(", ");
    if (typeof message === "string" && message.trim()) return message;
    if (!err.response) {
      return "Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.";
    }
  }
  return "Impossible de charger la vue d’ensemble pour le moment.";
}

function AgeBadge({
  ageDays,
  thresholds,
  prefix = "Plus ancien",
}: {
  ageDays: number | null | undefined;
  thresholds: OverviewThresholds;
  prefix?: string;
}) {
  if (ageDays == null) return null;
  const severity = getAgeSeverity(ageDays, thresholds);
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-medium",
        AGE_BADGE_STYLES[severity],
      )}
    >
      {prefix} : {formatAgeDays(ageDays)}
    </span>
  );
}

function StockPriorityCard({
  kind,
  summary,
}: {
  kind: "stockouts" | "lowStock";
  summary: AnalyticsStockAlertSummary;
}) {
  const isStockout = kind === "stockouts";
  const title = isStockout ? "Ruptures de stock" : "Stocks faibles";
  const description = isStockout
    ? "Articles dont le stock est épuisé."
    : "Articles sous leur stock minimum, hors ruptures.";
  const href = isStockout
    ? "/products?stockType=out_of_stock"
    : "/products?stockType=limited";
  const linkLabel = isStockout
    ? "Voir les ruptures"
    : "Voir les stocks faibles";
  const Icon = isStockout ? PackageX : TrendingDown;
  const remaining = summary.count - summary.items.length;

  return (
    <Card
      className={cn(
        "flex h-full flex-col overflow-hidden rounded-xl border transition-shadow hover:shadow-md",
        isStockout
          ? "border-destructive/30 bg-destructive/[0.03]"
          : "border-amber-500/30 bg-amber-500/[0.03]",
      )}
    >
      <div
        className={cn(
          "h-1 w-full bg-gradient-to-r to-transparent",
          isStockout
            ? "from-destructive/70 via-destructive/30"
            : "from-amber-500/70 via-amber-500/30",
        )}
      />
      <CardHeader className="flex flex-row items-start justify-between gap-3 p-5 pb-3">
        <div className="flex min-w-0 items-start gap-3">
          <div
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset",
              isStockout
                ? "bg-destructive/10 text-destructive ring-destructive/20"
                : "bg-amber-500/10 text-amber-600 ring-amber-500/20 dark:text-amber-400",
            )}
          >
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <CardTitle className="text-lg">{title}</CardTitle>
            <CardDescription className="mt-1">{description}</CardDescription>
          </div>
        </div>
        <div
          className={cn(
            "flex h-12 min-w-12 shrink-0 flex-col items-center justify-center rounded-xl px-2 text-center",
            isStockout
              ? "bg-destructive/10 text-destructive"
              : "bg-amber-500/10 text-amber-700 dark:text-amber-300",
          )}
          aria-label={`${summary.count} article${summary.count > 1 ? "s" : ""} concerné${summary.count > 1 ? "s" : ""}`}
        >
          <span className="text-2xl font-bold leading-none">
            {summary.count}
          </span>
          <span className="mt-0.5 text-[10px] font-medium uppercase tracking-wide">
            article{summary.count > 1 ? "s" : ""}
          </span>
        </div>
      </CardHeader>
      {summary.items.length > 0 && (
        <CardContent className="flex-1 px-5 pb-3 pt-0">
          <ul className="space-y-1.5">
            {summary.items.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-background/70 px-3 py-2 text-sm transition-colors hover:bg-background"
              >
                <span className="truncate font-medium text-foreground">
                  {item.name}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  Stock : {formatQuantity(item.stock)} / min.{" "}
                  {formatQuantity(item.minimumStock)}
                </span>
              </li>
            ))}
          </ul>
          {remaining > 0 && (
            <p className="mt-2 text-xs text-muted-foreground">
              + {remaining} autre{remaining > 1 ? "s" : ""} article
              {remaining > 1 ? "s" : ""}
            </p>
          )}
        </CardContent>
      )}
      <CardFooter className="mt-auto px-5 pb-5 pt-0">
        <Link
          to={href}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-card"
        >
          {linkLabel}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </CardFooter>
    </Card>
  );
}

function PendingOperationsCard({
  operations,
  thresholds,
}: {
  operations: AnalyticsPendingOperationSummary[];
  thresholds: OverviewThresholds;
}) {
  const totalCount = operations.reduce((sum, op) => sum + op.count, 0);

  return (
    <Card className="flex h-full flex-col overflow-hidden rounded-xl border-border transition-shadow hover:shadow-md lg:col-span-2">
      <div className="h-1 w-full bg-gradient-to-r from-primary/70 via-primary/30 to-transparent" />
      <CardHeader className="flex flex-row items-start justify-between gap-3 p-5 pb-4">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-inset ring-primary/20">
            <Clock className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <CardTitle className="text-lg">Opérations en attente</CardTitle>
            <CardDescription className="mt-1">
              Documents à confirmer ou à traiter dans vos modules.
            </CardDescription>
          </div>
        </div>
        <div className="flex h-12 min-w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-primary/10 px-2 text-center text-primary">
          <span className="text-2xl font-bold leading-none">{totalCount}</span>
          <span className="mt-0.5 text-[10px] font-medium uppercase tracking-wide">
            en attente
          </span>
        </div>
      </CardHeader>
      <CardContent className="flex-1 px-5 pb-5 pt-0">
        <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {operations.map((operation) => {
            const config = OPERATION_CONFIG[operation.key];
            const Icon = config.icon;
            return (
              <li key={operation.key} className="h-full">
                <Link
                  to={operation.href}
                  className="group flex h-full items-center gap-3 rounded-xl border border-border/60 bg-background/60 p-3 text-sm transition-all hover:border-primary/40 hover:bg-primary/[0.04] hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate font-medium text-foreground">
                        {config.label}
                      </span>
                      <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                        {operation.count} en attente
                      </span>
                    </span>
                    <span className="flex flex-wrap items-center gap-1.5">
                      <AgeBadge
                        ageDays={operation.oldestAgeDays}
                        thresholds={thresholds}
                      />
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                </Link>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}

function InventoryCorrectionsCard({
  summary,
  thresholds,
}: {
  summary: AnalyticsInventoryCorrectionSummary;
  thresholds: OverviewThresholds;
}) {
  const progress =
    summary.totalItems > 0
      ? Math.min(100, Math.round((summary.countedItems / summary.totalItems) * 100))
      : 0;

  return (
    <Card className="flex h-full flex-col overflow-hidden rounded-xl border-sky-500/30 bg-sky-500/[0.03] transition-shadow hover:shadow-md">
      <div className="h-1 w-full bg-gradient-to-r from-sky-500/70 via-sky-500/30 to-transparent" />
      <CardHeader className="flex flex-row items-start justify-between gap-3 p-5 pb-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 ring-1 ring-inset ring-sky-500/20 dark:text-sky-400">
            <ClipboardCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <CardTitle className="text-lg">
              Corrections d’inventaire en cours
            </CardTitle>
            <CardDescription className="mt-1">
              Inventaires démarrés et non encore clôturés.
            </CardDescription>
          </div>
        </div>
        <div className="flex h-12 min-w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-sky-500/10 px-2 text-center text-sky-700 dark:text-sky-300">
          <span className="text-2xl font-bold leading-none">{summary.count}</span>
          <span className="mt-0.5 text-[10px] font-medium uppercase tracking-wide">
            en cours
          </span>
        </div>
      </CardHeader>
      <CardContent className="flex-1 space-y-3 px-5 pb-3 pt-0">
        <div className="rounded-xl border border-border/60 bg-background/60 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-medium text-foreground">
              {summary.countedItems} / {summary.totalItems} article
              {summary.totalItems > 1 ? "s" : ""} compté
              {summary.totalItems > 1 ? "s" : ""}
            </span>
            <AgeBadge
              ageDays={summary.oldestAgeDays}
              thresholds={thresholds}
              prefix="Plus ancienne"
            />
          </div>
          <div
            className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-label="Avancement des corrections d’inventaire"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
          >
            <div
              className="h-full rounded-full bg-sky-500 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
        {summary.items.length > 0 && (
          <ul className="space-y-1">
            {summary.items.map((item) => (
              <li key={item.id}>
                <Link
                  to={`/inventory-corrections/${item.id}`}
                  className="group flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <span className="font-medium text-foreground">
                    Correction #{item.id}
                  </span>
                  <span className="flex items-center gap-2 text-xs text-muted-foreground">
                    {item.countedItems}/{item.totalItems} comptés
                    <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
      <CardFooter className="mt-auto px-5 pb-5 pt-0">
        <Link
          to="/inventory-corrections"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-card"
        >
          Voir les corrections
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </CardFooter>
    </Card>
  );
}

function AdminQueuesCard({
  queues,
  thresholds,
}: {
  queues: AnalyticsAdminQueueSummary[];
  thresholds: OverviewThresholds;
}) {
  return (
    <Card className="flex h-full flex-col overflow-hidden rounded-xl border-border/70 bg-muted/20 shadow-none">
      <CardHeader className="p-5 pb-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground ring-1 ring-inset ring-border">
            <UserPlus className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <CardTitle className="text-base">
              À traiter · Administration
            </CardTitle>
            <CardDescription className="mt-1 text-xs">
              Demandes administratives en attente de validation.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex-1 px-5 pb-5 pt-0">
        <ul className="space-y-2">
          {queues.map((queue) => {
            const config = ADMIN_QUEUE_CONFIG[queue.key];
            const Icon = config.icon;
            return (
              <li key={queue.key}>
                <Link
                  to={queue.href}
                  className="group flex items-center gap-3 rounded-xl border border-border/60 bg-background/60 px-3 py-2.5 text-sm transition-all hover:border-primary/30 hover:bg-background hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="truncate font-medium text-foreground">
                      {config.label}
                    </span>
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full border border-border bg-background px-2 py-0.5 text-[11px] font-semibold text-foreground">
                        {queue.count}
                      </span>
                      <AgeBadge
                        ageDays={queue.oldestAgeDays}
                        thresholds={thresholds}
                      />
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                </Link>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}

function PrioritiesEmptyState() {
  return (
    <Card className="overflow-hidden rounded-xl border-emerald-500/20 bg-emerald-500/[0.03]">
      <div className="h-1 w-full bg-gradient-to-r from-emerald-500/70 via-emerald-500/30 to-transparent" />
      <CardContent className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 ring-1 ring-inset ring-emerald-500/20 dark:text-emerald-400">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Rien d’urgent pour le moment
          </h2>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Aucune rupture, opération en attente ou correction d’inventaire ne
            requiert votre attention immédiate.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function UpcomingSection({
  items,
  canOpenCalendar,
}: {
  items: AnalyticsUpcomingItem[];
  canOpenCalendar: boolean;
}) {
  return (
    <section
      aria-labelledby="analytics-upcoming-heading"
      className="flex h-full flex-col"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-inset ring-primary/20">
            <CalendarClock className="h-4 w-4" />
          </span>
          <div>
            <h2
              id="analytics-upcoming-heading"
              className="text-base font-semibold leading-tight text-foreground"
            >
              À venir
            </h2>
            <p className="text-xs text-muted-foreground">
              7 prochains jours
            </p>
          </div>
        </div>
        {canOpenCalendar && (
          <Link
            to="/calendar"
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/10 hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            Calendrier
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
      <Card className="flex flex-1 flex-col overflow-hidden rounded-xl transition-shadow hover:shadow-md">
        {items.length === 0 ? (
          <CardContent className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-10 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <CalendarDays className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-foreground">
              Aucune échéance dans les 7 prochains jours
            </p>
            <p className="text-xs text-muted-foreground">
              Les événements et tâches à venir apparaîtront ici.
            </p>
          </CardContent>
        ) : (
          <ul className="divide-y divide-border/60">
            {items.map((item) => {
              const isTask = item.kind === "task";
              const Icon = isTask ? ListChecks : CalendarDays;
              return (
                <li key={item.id}>
                  <Link
                    to={item.href}
                    className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40"
                  >
                    <span
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                        item.isOverdue
                          ? "bg-destructive/10 text-destructive"
                          : isTask
                            ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
                            : "bg-blue-500/10 text-blue-600 dark:text-blue-400",
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-medium text-foreground">
                          {item.title}
                        </p>
                        {item.isOverdue && (
                          <Badge
                            variant="destructive"
                            className="px-2 py-0 text-[10px]"
                          >
                            En retard
                          </Badge>
                        )}
                        <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                          {isTask ? "Tâche" : "Événement"}
                        </span>
                      </div>
                      {item.description && (
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {item.description}
                        </p>
                      )}
                    </div>
                    <span
                      className={cn(
                        "shrink-0 whitespace-nowrap text-xs font-medium",
                        item.isOverdue
                          ? "text-destructive"
                          : "text-muted-foreground",
                      )}
                    >
                      {formatUpcomingDate(item.date)}
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </section>
  );
}

function RecentSection({
  items,
  canOpenNotifications,
}: {
  items: AnalyticsRecentItem[];
  canOpenNotifications: boolean;
}) {
  return (
    <section
      aria-labelledby="analytics-recent-heading"
      className="flex h-full flex-col"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-inset ring-primary/20">
            <Clock className="h-4 w-4" />
          </span>
          <div>
            <h2
              id="analytics-recent-heading"
              className="text-base font-semibold leading-tight text-foreground"
            >
              Activité récente
            </h2>
            <p className="text-xs text-muted-foreground">
              7 derniers jours
            </p>
          </div>
        </div>
        {canOpenNotifications && (
          <Link
            to="/notifications"
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/10 hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            Notifications
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
      <Card className="flex flex-1 flex-col overflow-hidden rounded-xl transition-shadow hover:shadow-md">
        {items.length === 0 ? (
          <CardContent className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-10 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Clock className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-foreground">
              Aucune activité au cours des 7 derniers jours
            </p>
            <p className="text-xs text-muted-foreground">
              Les mouvements et demandes récents apparaîtront ici.
            </p>
          </CardContent>
        ) : (
          <ul className="divide-y divide-border/60">
            {items.map((item) => {
              const config =
                RECENT_CONFIG[item.kind] ?? RECENT_CONFIG.notification;
              const Icon = config.icon;
              return (
                <li key={item.id}>
                  <Link
                    to={item.href}
                    className="group flex items-start gap-3 px-4 py-2.5 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40"
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                        config.iconBg,
                        config.iconClass,
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground">
                        {item.title}
                      </p>
                      {item.description && (
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {item.description}
                        </p>
                      )}
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {formatNotificationDate(item.date)}
                      </p>
                    </div>
                    <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </section>
  );
}

function OverviewSkeleton() {
  return (
    <div
      className="space-y-6"
      aria-busy="true"
      aria-live="polite"
      aria-label="Chargement de la vue d’ensemble"
    >
      <span className="sr-only">Chargement de la vue d’ensemble...</span>
      <div className="grid grid-flow-row-dense gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-start gap-3">
              <Skeleton className="h-11 w-11 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-3.5 w-56" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-start gap-3">
              <Skeleton className="h-11 w-11 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-52" />
                <Skeleton className="h-3.5 w-72" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} className="h-16 w-full rounded-xl" />
            ))}
          </CardContent>
        </Card>
        {[0, 1].map((index) => (
          <Card key={index}>
            <CardHeader>
              <div className="flex items-start gap-3">
                <Skeleton className="h-11 w-11 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-3.5 w-56" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              <Skeleton className="h-10 w-full rounded-lg" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {[0, 1].map((index) => (
          <Card key={index}>
            <CardHeader>
              <Skeleton className="h-5 w-52" />
            </CardHeader>
            <CardContent className="space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function AnalyticsOverview() {
  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = useMemo(
    () => new Set(permissions?.map((permission) => permission.name) ?? []),
    [permissions],
  );
  const can = useCallback(
    (permission: PermissionName) => permissionSet.has(permission),
    [permissionSet],
  );

  const [data, setData] = useState<AnalyticsOverviewResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOverview = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await getAnalyticsOverview();
      setData(response.data.data);
    } catch (err) {
      setError(getOverviewErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchOverview();
  }, [fetchOverview]);

  const thresholds = data?.thresholds ?? DEFAULT_THRESHOLDS;

  const stockouts = useMemo(() => {
    if (!can(PermissionName.ACCESS_PRODUCTS_PAGE)) return null;
    const summary = data?.priorities.stockouts;
    return summary && summary.count > 0 ? summary : null;
  }, [can, data]);

  const lowStock = useMemo(() => {
    if (!can(PermissionName.ACCESS_PRODUCTS_PAGE)) return null;
    const summary = data?.priorities.lowStock;
    return summary && summary.count > 0 ? summary : null;
  }, [can, data]);

  const pendingOperations = useMemo(
    () =>
      (data?.priorities.pendingOperations ?? []).filter(
        (operation) =>
          can(OPERATION_CONFIG[operation.key].permission) &&
          operation.count > 0,
      ),
    [can, data],
  );

  const inventoryCorrections = useMemo(() => {
    if (!can(PermissionName.ACCESS_INVENTORY_CORRECTIONS_PAGE)) return null;
    const summary = data?.priorities.inventoryCorrections;
    return summary && summary.count > 0 ? summary : null;
  }, [can, data]);

  const adminQueues = useMemo(
    () =>
      (data?.priorities.adminQueues ?? []).filter(
        (queue) =>
          can(ADMIN_QUEUE_CONFIG[queue.key].permission) && queue.count > 0,
      ),
    [can, data],
  );

  const hasPriorities = Boolean(
    stockouts ||
      pendingOperations.length > 0 ||
      lowStock ||
      inventoryCorrections ||
      adminQueues.length > 0,
  );

  const priorityBlockCount = [
    stockouts,
    pendingOperations.length > 0,
    lowStock,
    inventoryCorrections,
    adminQueues.length > 0,
  ].filter(Boolean).length;

  const canSeeUpcoming =
    can(PermissionName.ACCESS_CALENDAR_PAGE) ||
    can(PermissionName.VIEW_TASK);
  const canSeeRecent =
    can(PermissionName.ACCESS_IMPORTS_PAGE) ||
    can(PermissionName.ACCESS_EXPORTS_PAGE) ||
    can(PermissionName.ACCESS_PENDING_REQUESTS_PAGE) ||
    can(PermissionName.ACCESS_CONFIRMED_REQUESTS_PAGE) ||
    can(PermissionName.ACCESS_PENDING_PURCHASE_REQUESTS_PAGE) ||
    can(PermissionName.ACCESS_CONFIRMED_PURCHASE_REQUESTS_PAGE) ||
    can(PermissionName.ACCESS_RETURNS_PAGE) ||
    can(PermissionName.ACCESS_INVENTORY_CORRECTIONS_PAGE) ||
    can(PermissionName.RECEIVE_NOTIFICATIONS);

  const upcomingItems = canSeeUpcoming ? (data?.upcoming ?? []) : [];
  const recentItems = canSeeRecent ? (data?.recent ?? []) : [];
  const canOpenNotifications = can(PermissionName.RECEIVE_NOTIFICATIONS);

  return (
    <DashboardLayout>
      <div className="mb-8 overflow-hidden rounded-2xl border border-border/70 bg-gradient-to-br from-card via-card to-primary/[0.05] p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/15 to-primary/5 text-primary ring-1 ring-inset ring-primary/20">
              <LayoutDashboard className="h-7 w-7" />
            </div>
            <div>
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Opérations / Vue d’ensemble
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-foreground">
                Vue d’ensemble
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-muted-foreground sm:text-base">
                Ce qui demande votre attention, ce qui a changé, ce qui arrive.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {data && (
              <p className="rounded-full border border-border/60 bg-background/70 px-3 py-1.5 text-xs text-muted-foreground">
                Mis à jour le {formatNotificationDate(data.generatedAt)}
              </p>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={() => void fetchOverview()}
              disabled={isLoading}
              className="h-10 gap-2 bg-background/70 shadow-sm"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Actualiser
            </Button>
          </div>
        </div>
      </div>

      {error && data && (
        <StatusBanner
          variant="warning"
          title="Actualisation impossible"
          description={error}
          className="mb-6"
        />
      )}

      {isLoading && !data ? (
        <OverviewSkeleton />
      ) : error && !data ? (
        <Card className="border-destructive/30 bg-destructive/[0.03]">
          <CardContent className="flex flex-col items-center justify-center gap-3 px-6 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Impossible de charger la vue d’ensemble
              </h2>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">
                {error}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => void fetchOverview()}
              className="gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Réessayer
            </Button>
          </CardContent>
        </Card>
      ) : (
        data && (
          <div className="space-y-7">
            <section aria-labelledby="analytics-priorities-heading">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 ring-1 ring-inset ring-amber-500/20 dark:text-amber-400">
                    <ListChecks className="h-4 w-4" />
                  </span>
                  <div>
                    <h2
                      id="analytics-priorities-heading"
                      className="text-base font-semibold leading-tight text-foreground"
                    >
                      À traiter maintenant
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Les priorités qui demandent une action de votre part.
                    </p>
                  </div>
                </div>
                {hasPriorities && (
                  <span className="rounded-full border border-border/70 bg-muted/40 px-2.5 py-1 text-xs font-medium text-muted-foreground">
                    {priorityBlockCount} priorité
                    {priorityBlockCount > 1 ? "s" : ""}
                  </span>
                )}
              </div>

              {!hasPriorities ? (
                <PrioritiesEmptyState />
              ) : (
                <div className="grid grid-flow-row-dense gap-4 lg:grid-cols-2">
                  {stockouts && (
                    <StockPriorityCard kind="stockouts" summary={stockouts} />
                  )}

                  {pendingOperations.length > 0 && (
                    <PendingOperationsCard
                      operations={pendingOperations}
                      thresholds={thresholds}
                    />
                  )}

                  {lowStock && (
                    <StockPriorityCard kind="lowStock" summary={lowStock} />
                  )}

                  {inventoryCorrections && (
                    <InventoryCorrectionsCard
                      summary={inventoryCorrections}
                      thresholds={thresholds}
                    />
                  )}

                  {adminQueues.length > 0 && (
                    <AdminQueuesCard
                      queues={adminQueues}
                      thresholds={thresholds}
                    />
                  )}
                </div>
              )}
            </section>

            {(canSeeUpcoming || canSeeRecent) && (
              <div className="grid gap-6 lg:grid-cols-2">
                {canSeeUpcoming && (
                  <UpcomingSection
                    items={upcomingItems}
                    canOpenCalendar={can(PermissionName.ACCESS_CALENDAR_PAGE)}
                  />
                )}
                {canSeeRecent && (
                  <RecentSection
                    items={recentItems}
                    canOpenNotifications={canOpenNotifications}
                  />
                )}
              </div>
            )}
          </div>
        )
      )}
    </DashboardLayout>
  );
}
