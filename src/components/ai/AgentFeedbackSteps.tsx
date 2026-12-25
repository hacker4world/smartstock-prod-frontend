import { AlertTriangle, Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AiAgentFeedbackEvent } from "@/models/AiAgentFeedback.model";

export const AGENT_FEEDBACK_FALLBACK = "Connexion à l'agent SmartStock…";

export function getLatestAgentFeedbackMessage(
  steps: AiAgentFeedbackEvent[],
): string {
  const latest = steps[steps.length - 1];
  return latest?.message ?? AGENT_FEEDBACK_FALLBACK;
}

export function AgentFeedbackSteps({
  steps,
  className,
}: {
  steps: AiAgentFeedbackEvent[];
  className?: string;
}) {
  if (steps.length === 0) {
    return (
      <span className={cn("ai-text-shimmer text-xs font-medium", className)}>
        {AGENT_FEEDBACK_FALLBACK}
      </span>
    );
  }

  return (
    <ol className={cn("space-y-1.5", className)}>
      {steps.map((step) => {
        const isError = step.status === "error";
        const isDone = step.status === "done";
        return (
          <li
            key={`${step.step}-${step.phase}`}
            className="flex items-start gap-2 text-xs leading-snug"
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
          </li>
        );
      })}
    </ol>
  );
}
