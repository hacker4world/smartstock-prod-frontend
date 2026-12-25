export const AI_AGENT_FEEDBACK_EVENT = "ai:agent-feedback";

export type AiAgentFeedbackPhase =
  | "started"
  | "thinking"
  | "tool_call"
  | "tool_result"
  | "finalizing"
  | "error";

export type AiAgentFeedbackStatus = "active" | "done" | "error";

export interface AiAgentFeedbackEvent {
  conversationId: number;
  requestId: string;
  step: number;
  phase: AiAgentFeedbackPhase;
  status: AiAgentFeedbackStatus;
  round: number;
  message: string;
  toolName?: string;
  toolLabel?: string;
  toolArguments?: string;
  detail?: string;
  timestamp: string;
}

const PHASES: ReadonlySet<string> = new Set([
  "started",
  "thinking",
  "tool_call",
  "tool_result",
  "finalizing",
  "error",
]);

const STATUSES: ReadonlySet<string> = new Set(["active", "done", "error"]);

export function isAiAgentFeedbackEvent(
  value: unknown,
): value is AiAgentFeedbackEvent {
  if (!value || typeof value !== "object") return false;
  const event = value as Record<string, unknown>;
  return (
    typeof event.conversationId === "number" &&
    typeof event.requestId === "string" &&
    typeof event.step === "number" &&
    typeof event.phase === "string" &&
    PHASES.has(event.phase) &&
    typeof event.status === "string" &&
    STATUSES.has(event.status) &&
    typeof event.round === "number" &&
    typeof event.message === "string" &&
    event.message.trim().length > 0
  );
}
