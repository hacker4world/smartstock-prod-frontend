import type { ProjectStatus } from "@/models/Project.model";
import { cn } from "@/lib/utils";

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  in_progress: "En cours",
  completed: "Terminé",
};

export const PROJECT_STATUS_STYLES: Record<ProjectStatus, string> = {
  in_progress:
    "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800",
  completed:
    "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800",
};

export function ProjectStatusBadge({
  status,
  className,
}: {
  status: ProjectStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
        PROJECT_STATUS_STYLES[status],
        className,
      )}
    >
      {PROJECT_STATUS_LABELS[status]}
    </span>
  );
}
