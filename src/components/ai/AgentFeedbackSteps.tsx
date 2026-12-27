import { AlertTriangle, Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AiAgentFeedbackEvent } from "@/models/AiAgentFeedback.model";

export const AGENT_FEEDBACK_FALLBACK = "Connexion à l'agent SmartStock…";

export function getLatestAgentFeedbackMessage(
  feedback?: AiAgentFeedbackEvent | null,
): string {
  return feedback?.message ?? AGENT_FEEDBACK_FALLBACK;
}

export function AgentFeedbackSteps({
  step,
  className,
}: {
  step?: AiAgentFeedbackEvent | null;
  className?: string;
}) {
  if (!step) {
    return (
      <span
        className={cn("ai-text-shimmer text-xs font-medium", className)}
        aria-live="polite"
      >
        {AGENT_FEEDBACK_FALLBACK}
      </span>
    );
  }

  const isError = step.status === "error";
  const isDone = step.status === "done";

  return (
    <div
      aria-live="polite"
      className={cn("flex items-start gap-2 text-xs leading-snug", className)}
    >
      {isError ? (
        <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-destructive" />
      ) : isDone ? (
        <Check className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
      ) : (
        <Loader2 className="mt-0.5 h-3 w-3 shrink-0 animate-spin text-emerald-500" />
      )}
      <span
        className={cn(
          "min-w-0",
          isError
            ? "text-destructive"
            : isDone
              ? "text-muted-foreground"
              : "ai-text-shimmer font-medium text-foreground",
        )}
        title={step.detail}
      >
        {step.message}
      </span>
    </div>
  );
}
