export interface AiSkill {
  id: number;
  name: string;
  description: string;
  content: string;
  usageCount: number;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAiSkillPayload {
  name: string;
  description: string;
  content: string;
  enabled?: boolean;
}

export interface UpdateAiSkillPayload {
  name?: string;
  description?: string;
  content?: string;
  enabled?: boolean;
}

export interface ListAiSkillsParams {
  search?: string;
  enabled?: boolean;
}
