import { AxiosResponse } from "axios";
import type { ApiResponse } from "@/models/global.model";
import { apiClient } from "./axios.client";

export interface AiAgentSettings {
  id: number;
  enabled: boolean;
}

/** GET /ai-agent/settings — returns the persisted AI agent settings. */
export async function getAiAgentSettings(): Promise<AiAgentSettings> {
  const response: AxiosResponse<ApiResponse<AiAgentSettings>> =
    await apiClient.get("/ai-agent/settings");
  return response.data.data;
}

/** PATCH /ai-agent/settings — enables or disables the AI agent. */
export async function updateAiAgentSettings(
  enabled: boolean,
): Promise<AiAgentSettings> {
  const response: AxiosResponse<ApiResponse<AiAgentSettings>> =
    await apiClient.patch("/ai-agent/settings", { enabled });
  return response.data.data;
}
