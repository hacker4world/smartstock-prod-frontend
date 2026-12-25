import type { AiAgentFeedbackEvent } from "@/models/AiAgentFeedback.model";

type AgentFeedbackListener = (event: AiAgentFeedbackEvent) => void;

const listeners = new Set<AgentFeedbackListener>();

/** Subscribe to realtime AI agent steps pushed by the backend WebSocket. */
export function subscribeToAgentFeedback(
  listener: AgentFeedbackListener,
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function publishAgentFeedback(event: AiAgentFeedbackEvent): void {
  for (const listener of Array.from(listeners)) {
    try {
      listener(event);
    } catch {
      // One broken subscriber must not prevent other subscribers from updating.
    }
  }
}
