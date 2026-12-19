import { ReactNode } from "react";
import { CheckCircle2 } from "lucide-react";

interface ProductFormSectionProps {
  step: string;
  icon: ReactNode;
  title: string;
  description: string;
  children: ReactNode;
}

/**
 * Shared section card used by the create and modify product forms so both
 * pages share the exact same layout and visual language.
 */
export function ProductFormSection({
  step,
  icon,
  title,
  description,
  children,
}: ProductFormSectionProps) {
  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="flex items-start gap-4 border-b border-border/70 bg-muted/30 px-6 py-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold tabular-nums text-primary">
              {step}
            </span>
            <h2 className="text-base font-semibold text-foreground">
              {title}
            </h2>
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
      <div className="p-6">{children}</div>
    </section>
  );
}

interface ProductSummaryRowProps {
  icon: ReactNode;
  label: string;
  value?: string;
  placeholder: string;
}

export function ProductSummaryRow({
  icon,
  label,
  value,
  placeholder,
}: ProductSummaryRowProps) {
  return (
    <div className="flex items-start justify-between gap-3 py-2.5">
      <span className="flex items-center gap-2 text-sm text-muted-foreground">
        {icon}
        {label}
      </span>
      <span
        className={
          value
            ? "max-w-[60%] truncate text-right text-sm font-medium text-foreground"
            : "max-w-[60%] text-right text-sm italic text-muted-foreground/70"
        }
        title={value}
      >
        {value || placeholder}
      </span>
    </div>
  );
}

interface ProductFormActionsProps {
  note: string;
  children: ReactNode;
}

export function ProductFormActions({ note, children }: ProductFormActionsProps) {
  return (
    <div className="flex flex-col-reverse items-stretch justify-between gap-3 rounded-2xl border border-border bg-card px-6 py-4 shadow-sm sm:flex-row sm:items-center">
      <p className="text-xs text-muted-foreground">{note}</p>
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
        {children}
      </div>
    </div>
  );
}

interface ProductSummaryCardProps {
  children: ReactNode;
}

export function ProductSummaryCard({ children }: ProductSummaryCardProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="flex items-center gap-2 border-b border-border/70 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent px-5 py-4">
        <CheckCircle2 className="h-4 w-4 text-primary" />
        <h2 className="text-sm font-semibold text-foreground">
          Récapitulatif
        </h2>
      </div>
      <div className="divide-y divide-border/60 px-5 py-2">{children}</div>
    </div>
  );
}
