import { isAxiosError } from "axios";
import { cn } from "@/lib/utils";
import type {
  InventoryCorrectionStatus,
  InventoryCorrectionType,
} from "@/models/inventoryCorrection.model";

export function getApiErrorMessage(err: unknown, fallback: string): string {
  if (isAxiosError(err)) {
    const message = (err.response?.data as { message?: string | string[] })
      ?.message;
    if (Array.isArray(message)) return message.join(", ");
    if (typeof message === "string" && message.trim()) return message;
  }
  return fallback;
}

const numberFormatter = new Intl.NumberFormat("fr-FR", {
  maximumFractionDigits: 2,
});

export function formatStock(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return numberFormatter.format(Number(value));
}

export function formatSignedStock(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  const numeric = Number(value);
  if (numeric > 0) return `+${numberFormatter.format(numeric)}`;
  return numberFormatter.format(numeric);
}

export function deltaTextClass(value: number | null | undefined): string {
  if (value === null || value === undefined) return "text-muted-foreground";
  const numeric = Number(value);
  if (numeric > 0) return "text-emerald-600";
  if (numeric < 0) return "text-destructive";
  return "text-muted-foreground";
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export const STATUS_META: Record<
  InventoryCorrectionStatus,
  { label: string; className: string }
> = {
  in_progress: {
    label: "En cours",
    className: "border-amber-500/30 bg-amber-500/10 text-amber-600",
  },
  completed: {
    label: "Finalisée",
    className: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600",
  },
  cancelled: {
    label: "Annulée",
    className: "border-slate-500/30 bg-slate-500/10 text-muted-foreground",
  },
};

export function StatusBadge({ status }: { status: InventoryCorrectionStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        meta.className,
      )}
    >
      {meta.label}
    </span>
  );
}

export const TYPE_META: Record<
  InventoryCorrectionType,
  { label: string; className: string }
> = {
  annual: {
    label: "Annuelle",
    className: "border-violet-500/30 bg-violet-500/10 text-violet-600",
  },
  monthly: {
    label: "Mensuelle",
    className: "border-sky-500/30 bg-sky-500/10 text-sky-600",
  },
  unopinionated: {
    label: "Ponctuelle",
    className: "border-slate-500/30 bg-slate-500/10 text-muted-foreground",
  },
};

export function TypeBadge({ type }: { type: InventoryCorrectionType }) {
  const meta = TYPE_META[type] ?? TYPE_META.unopinionated;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        meta.className,
      )}
    >
      {meta.label}
    </span>
  );
}

export type ParsedCount =
  | { valid: true; value: number | null }
  | { valid: false; value: null };

export function parseCount(raw: string): ParsedCount {
  const trimmed = raw.trim().replace(",", ".");
  if (trimmed === "") return { valid: true, value: null };
  const numeric = Number(trimmed);
  if (!Number.isFinite(numeric) || numeric < 0) {
    return { valid: false, value: null };
  }
  return { valid: true, value: Math.round(numeric * 100) / 100 };
}
