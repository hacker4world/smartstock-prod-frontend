import type { TaskStatus } from "@/models/Task.model";
import {
  CheckCircle2,
  Clock,
  Loader,
  type LucideIcon,
} from "lucide-react";

/** Select options used by the status picker in the tasks table */
export const TASK_STATUS_OPTIONS: {
  value: TaskStatus;
  label: string;
  icon: LucideIcon;
}[] = [
  { value: "pending", label: "En attente", icon: Clock },
  { value: "in_progress", label: "En cours", icon: Loader },
  { value: "completed", label: "Terminée", icon: CheckCircle2 },
];

/** Soft, badge-like background/text/border combos per status (light + dark) */
export const TASK_STATUS_STYLES: Record<TaskStatus, string> = {
  pending:
    "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800",
  in_progress:
    "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800",
  completed:
    "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800",
};

/** French label for each status */
export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  pending: "En attente",
  in_progress: "En cours",
  completed: "Terminée",
};

/** Small dot / icon color used inside status badges and filter chips */
export const TASK_STATUS_DOT_STYLES: Record<TaskStatus, string> = {
  pending: "bg-amber-500",
  in_progress: "bg-blue-500",
  completed: "bg-emerald-500",
};

/** Solid pill colors used for the active filter chip of a given status */
export const TASK_STATUS_CHIP_STYLES: Record<TaskStatus, string> = {
  pending:
    "bg-amber-500 border-amber-500 text-white",
  in_progress: "bg-blue-500 border-blue-500 text-white",
  completed:
    "bg-emerald-500 border-emerald-500 text-white",
};

/** Icon per status, for badges and filter chips */
export const TASK_STATUS_ICONS: Record<TaskStatus, LucideIcon> = {
  pending: Clock,
  in_progress: Loader,
  completed: CheckCircle2,
};
