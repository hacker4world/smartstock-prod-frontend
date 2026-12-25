import type { AxiosResponse } from "axios";
import type { ApiResponse } from "@/models/global.model";
import type {
  AiSkill,
  CreateAiSkillPayload,
  ListAiSkillsParams,
  UpdateAiSkillPayload,
} from "@/models/AiSkill.model";
import { apiClient } from "./axios.client";

/** GET /ai-agent/skills — list all AI skills with optional filters. */
export async function getAllAiSkills(
  params?: ListAiSkillsParams,
): Promise<ApiResponse<AiSkill[]>> {
  const response: AxiosResponse<ApiResponse<AiSkill[]>> = await apiClient.get(
    "/ai-agent/skills",
    { params },
  );
  return response.data;
}

/** GET /ai-agent/skills/:id — fetch a single AI skill by ID. */
export async function getAiSkillById(
  id: number,
): Promise<ApiResponse<AiSkill>> {
  const response: AxiosResponse<ApiResponse<AiSkill>> = await apiClient.get(
    `/ai-agent/skills/${id}`,
  );
  return response.data;
}

/** POST /ai-agent/skills — create a new AI skill. */
export async function createAiSkill(
  payload: CreateAiSkillPayload,
): Promise<ApiResponse<AiSkill>> {
  const response: AxiosResponse<ApiResponse<AiSkill>> = await apiClient.post(
    "/ai-agent/skills",
    payload,
  );
  return response.data;
}

/** PATCH /ai-agent/skills/:id — update an existing AI skill. */
export async function updateAiSkill(
  id: number,
  payload: UpdateAiSkillPayload,
): Promise<ApiResponse<AiSkill>> {
  const response: AxiosResponse<ApiResponse<AiSkill>> = await apiClient.patch(
    `/ai-agent/skills/${id}`,
    payload,
  );
  return response.data;
}

/** DELETE /ai-agent/skills/:id — delete an AI skill. */
export async function deleteAiSkill(id: number): Promise<ApiResponse<null>> {
  const response: AxiosResponse<ApiResponse<null>> = await apiClient.delete(
    `/ai-agent/skills/${id}`,
  );
  return response.data;
}
