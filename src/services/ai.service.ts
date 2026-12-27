import axios from "axios";
import type { ApiResponse } from "@/models/global.model";
import { apiClient } from "./axios.client";

export interface AiChatResponse {
  reply: string;
  conversationId: number;
}

export type AiMessageRole = "user" | "assistant" | "tool";

export type AiMessageType =
  | "user_message"
  | "assistant_message"
  | "reasoning"
  | "tool_call"
  | "tool_result"
  | "final_message";

export interface AiAttachmentDto {
  id: number;
  fileName: string;
  mimeType: string;
  size: number;
  url: string;
}

export interface AiStoredMessage {
  id: number;
  sequence: number;
  turnId: number | null;
  role: AiMessageRole;
  type: AiMessageType;
  content: string | null;
  toolCallId: string | null;
  toolName: string | null;
  toolArguments: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
}

export function extractAiMessageAttachments(
  metadata: Record<string, unknown> | null | undefined,
): AiAttachmentDto[] {
  const raw = metadata?.attachments;
  if (!Array.isArray(raw)) return [];
  const items: AiAttachmentDto[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const record = entry as Record<string, unknown>;
    if (
      typeof record.id !== "number" ||
      typeof record.fileName !== "string" ||
      typeof record.mimeType !== "string" ||
      typeof record.size !== "number" ||
      typeof record.url !== "string"
    ) {
      continue;
    }
    items.push({
      id: record.id,
      fileName: record.fileName,
      mimeType: record.mimeType,
      size: record.size,
      url: record.url,
    });
  }
  return items;
}

export interface AiConversationSummary {
  id: number;
  name: string;
}

export interface AiConversationDetail {
  id: number;
  name: string;
  createdAt: string;
  updatedAt: string;
  messages: AiStoredMessage[];
}

function extractServerMessage(error: unknown): string | null {
  if (!axios.isAxiosError(error)) return null;
  const data = error.response?.data as
    | { message?: string | string[]; error?: string }
    | undefined;
  if (!data) return null;
  if (Array.isArray(data.message)) {
    return data.message.filter(Boolean).join(", ") || null;
  }
  if (typeof data.message === "string" && data.message.trim()) {
    return data.message.trim();
  }
  if (typeof data.error === "string" && data.error.trim()) {
    return data.error.trim();
  }
  return null;
}

export function getAiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      return "The assistant took too long to respond. Please try again with a narrower question.";
    }
    if (!error.response) {
      return "Could not reach the SmartStock server. Make sure the backend is running and try again.";
    }
    const status = error.response.status;
    const serverMessage = extractServerMessage(error);
    if (status === 429) {
      return (
        serverMessage ||
        "The AI provider is rate-limiting requests right now. Please wait a moment and try again."
      );
    }
    if (status >= 500) {
      return (
        serverMessage ||
        "The assistant ran into a server error while processing your request. Please try again."
      );
    }
    return serverMessage || `The request failed (HTTP ${status}). Please try again.`;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return "Something went wrong while contacting the assistant. Please try again.";
}

export const aiService = {
  /** GET /ai/conversations — summaries (id + AI-generated name) of owned conversations. */
  async listConversations(): Promise<AiConversationSummary[]> {
    const response =
      await apiClient.get<ApiResponse<AiConversationSummary[]>>(
        "/ai/conversations",
      );
    const conversations = response.data?.data;
    if (!Array.isArray(conversations)) {
      throw new Error("The server returned an unexpected conversations list.");
    }
    return conversations;
  },

  /** GET /ai/conversations/:id — one owned conversation with its ordered messages. */
  async getConversation(id: number): Promise<AiConversationDetail> {
    const response = await apiClient.get<ApiResponse<AiConversationDetail>>(
      `/ai/conversations/${id}`,
    );
    const conversation = response.data?.data;
    if (!conversation || !Array.isArray(conversation.messages)) {
      throw new Error("The server returned an unexpected conversation.");
    }
    return conversation;
  },

  /**
   * POST /ai/conversations — creates a conversation. Pass the first user
   * message so the AI can resolve a meaningful conversation name.
   */
  async createConversation(
    message?: string,
  ): Promise<AiConversationSummary> {
    const response = await apiClient.post<ApiResponse<AiConversationSummary>>(
      "/ai/conversations",
      message ? { message } : {},
    );
    const conversation = response.data?.data;
    if (!conversation || typeof conversation.id !== "number") {
      throw new Error("The server returned an unexpected conversation.");
    }
    return conversation;
  },

  /** DELETE /ai/conversations/:id — deletes an owned conversation and its messages. */
  async deleteConversation(id: number): Promise<void> {
    await apiClient.delete(`/ai/conversations/${id}`);
  },

  /** POST /ai/attachments — uploads one image attachment for an AI chat turn. */
  async uploadAttachment(file: File): Promise<AiAttachmentDto> {
    const formData = new FormData();
    formData.append("file", file);
    const response = await apiClient.post<ApiResponse<AiAttachmentDto>>(
      "/ai/attachments",
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      },
    );
    const attachment = response.data?.data;
    if (!attachment || typeof attachment.id !== "number") {
      throw new Error("The server returned an unexpected attachment.");
    }
    return attachment;
  },

  /** POST /ai/chat — runs the SmartStock agent and returns its Markdown reply. */
  async chat(
    conversationId: number,
    message: string,
    requestId?: string,
    attachmentIds?: number[],
  ): Promise<AiChatResponse> {
    const response = await apiClient.post<ApiResponse<AiChatResponse>>(
      "/ai/chat",
      {
        conversationId,
        message,
        ...(requestId ? { requestId } : {}),
        ...(attachmentIds?.length ? { attachmentIds } : {}),
      },
      // 0 disables Axios' client-side timeout so long-running agent turns can finish.
      { timeout: 0 },
    );
    const data = response.data?.data;
    if (!data || typeof data.reply !== "string") {
      throw new Error("The assistant returned an unexpected response.");
    }
    return data;
  },
};
