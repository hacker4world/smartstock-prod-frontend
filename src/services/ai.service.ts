import axios from "axios";
import type { ApiResponse } from "@/models/global.model";
import { apiClient } from "./axios.client";

export interface AiChatResponse {
  reply: string;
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
  /** POST /ai/chat — runs the SmartStock agent and returns its Markdown reply. */
  async chat(message: string): Promise<string> {
    const response = await apiClient.post<ApiResponse<AiChatResponse>>(
      "/ai/chat",
      { message },
      { timeout: 180000 },
    );
    const reply = response.data?.data?.reply;
    if (typeof reply !== "string") {
      throw new Error("The assistant returned an unexpected response.");
    }
    return reply;
  },
};
