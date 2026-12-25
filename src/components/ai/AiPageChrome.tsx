import type { ReactNode } from "react";
import { Sparkles } from "lucide-react";
import { PrismMascot } from "@/components/ai/AiAgentWidget";
import { useAiSettingsStore } from "@/store/aiSettingsStore";
import { cn } from "@/lib/utils";

export const AI_PRIMARY_BUTTON_CLASS =
  "border-0 bg-gradient-to-r from-cyan-500 to-indigo-500 text-white shadow-[0_10px_28px_-14px_rgba(34,211,238,0.9)] transition-all hover:from-cyan-400 hover:to-indigo-400 disabled:opacity-60";

export const AI_CARD_CLASS =
  "rounded-2xl border border-border bg-card shadow-sm transition-all duration-300 hover:border-cyan-500/25 hover:shadow-[0_14px_40px_-28px_rgba(34,211,238,0.55)]";

export const AI_HERO_CARD_CLASS =
  "relative overflow-hidden rounded-2xl border border-cyan-500/30 bg-card shadow-[0_18px_50px_-34px_rgba(34,211,238,0.8)] transition-all duration-300";

export const AI_SWITCH_CLASS =
  "[&>span]:bg-white [&>span]:shadow-sm data-[state=checked]:!bg-cyan-500 dark:data-[state=checked]:!bg-cyan-400";

export function AiGlowBackdrop({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 bg-gradient-to-r from-cyan-500/[0.07] via-indigo-500/[0.05] to-fuchsia-500/[0.07]",
        className,
      )}
    />
  );
}

interface AiPageHeaderProps {
  title: string;
  badge: string;
  description: string;
  badgeIcon?: ReactNode;
  actions?: ReactNode;
  meta?: ReactNode;
}

/**
 * Shared header matching AiConfiguration: glowing PrismMascot, indigo pill
 * badge, crisp typography, and optional right-side action buttons.
 */
export function AiPageHeader({
  title,
  badge,
  description,
  badgeIcon,
  actions,
  meta,
}: AiPageHeaderProps) {
  const isEnabled = useAiSettingsStore((state) => state.enabled);

  return (
    <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex min-w-0 items-start gap-4">
        <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0 rounded-full bg-cyan-400/20 blur-xl transition-opacity duration-300",
              isEnabled ? "opacity-100" : "opacity-0",
            )}
          />
          <PrismMascot size="lg" active={isEnabled} />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="truncate text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {title}
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-300">
              {badgeIcon ?? <Sparkles className="h-2.5 w-2.5" />}
              {badge}
            </span>
            {meta}
          </div>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            {description}
          </p>
        </div>
      </div>

      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}

interface AiFormSectionProps {
  step: string;
  icon: ReactNode;
  title: string;
  description: string;
  accent?: string;
  children: ReactNode;
}

export function AiFormSection({
  step,
  icon,
  title,
  description,
  accent = "from-cyan-500 to-indigo-500",
  children,
}: AiFormSectionProps) {
  return (
    <section className={cn("overflow-hidden", AI_CARD_CLASS)}>
      <div className="relative flex items-start gap-3.5 border-b border-border/60 p-5 sm:px-6">
        <AiGlowBackdrop className="opacity-50" />
        <span
          className={cn(
            "relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm",
            accent,
          )}
        >
          {icon}
        </span>
        <div className="relative min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-cyan-500/25 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-cyan-700 dark:text-cyan-300">
              {step}
            </span>
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              {title}
            </h2>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>
      </div>
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}

export function AiSummaryCard({
  title = "Récapitulatif",
  icon,
  children,
}: {
  title?: string;
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={cn("overflow-hidden", AI_CARD_CLASS)}>
      <div className="relative flex items-center gap-2 border-b border-border/60 px-5 py-4">
        <AiGlowBackdrop />
        <span className="relative flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500 to-indigo-500 text-white shadow-sm">
          {icon ?? <Sparkles className="h-3.5 w-3.5" />}
        </span>
        <h2 className="relative text-sm font-semibold text-foreground">
          {title}
        </h2>
      </div>
      <div className="divide-y divide-border/50 px-5 py-2">{children}</div>
    </div>
  );
}

export function AiFormActions({
  note,
  children,
}: {
  note: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col-reverse items-stretch justify-between gap-3 rounded-2xl border border-dashed border-border bg-muted/20 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
      <p className="text-xs text-muted-foreground">{note}</p>
      <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center">
        {children}
      </div>
    </div>
  );
}

export function AiStatusBadge({
  active,
  activeLabel = "Active",
  inactiveLabel = "Inactive",
}: {
  active: boolean;
  activeLabel?: string;
  inactiveLabel?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
        active
          ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300"
          : "border-border bg-muted text-muted-foreground",
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          active
            ? "bg-cyan-500 shadow-[0_0_8px_rgba(34,211,238,0.9)]"
            : "bg-muted-foreground/50",
        )}
      />
      {active ? activeLabel : inactiveLabel}
    </span>
  );
}
