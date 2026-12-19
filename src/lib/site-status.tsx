import type { ConstructionSiteStatus } from "@/models/ConstructionSite.model";
import { cn } from "@/lib/utils";
import { CheckCircle2, Clock, Loader, type LucideIcon } from "lucide-react";

/** French label for each construction site status */
export const SITE_STATUS_LABELS: Record<ConstructionSiteStatus, string> = {
  not_started: "Pas encore commencé",
  in_progress: "En cours",
  completed: "Terminé",
};

/** Soft badge colors per status (light + dark) */
export const SITE_STATUS_STYLES: Record<ConstructionSiteStatus, string> = {
  not_started:
    "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800",
  in_progress:
    "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800",
  completed:
    "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800",
};

/** Icon per status */
export const SITE_STATUS_ICONS: Record<ConstructionSiteStatus, LucideIcon> = {
  not_started: Clock,
  in_progress: Loader,
  completed: CheckCircle2,
};

interface SiteStatusBadgeProps {
  status: ConstructionSiteStatus;
  className?: string;
}

/** Small pill displaying a construction site's status */
export function SiteStatusBadge({ status, className }: SiteStatusBadgeProps) {
  const normalized: ConstructionSiteStatus = status ?? "not_started";
  const Icon = SITE_STATUS_ICONS[normalized] ?? Clock;
  const label = SITE_STATUS_LABELS[normalized] ?? SITE_STATUS_LABELS.not_started;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap",
        SITE_STATUS_STYLES[normalized] ?? SITE_STATUS_STYLES.not_started,
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}
