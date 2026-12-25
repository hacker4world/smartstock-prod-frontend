import type { AxiosResponse } from "axios";
import type { ApiResponse } from "@/models/global.model";
import type {
  AiDocument,
  CreateAiDocumentPayload,
  ListAiDocumentsParams,
  UpdateAiDocumentPayload,
} from "@/models/AiDocument.model";
import { apiClient, base_url } from "./axios.client";

/** Builds the public URL for an uploaded AI document. */
export function getAiDocumentUrl(filePath: string): string {
  return `${base_url}/uploads/${filePath}`;
}

/** Formats a byte size into a compact human-readable label. */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 o";
  const units = ["o", "Ko", "Mo", "Go"];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  const value = bytes / 1024 ** index;
  return `${value >= 10 || index === 0 ? Math.round(value) : value.toFixed(1)} ${units[index]}`;
}

/** GET /ai-agent/documents — list all managed AI documents. */
export async function getAllAiDocuments(
  params?: ListAiDocumentsParams,
): Promise<ApiResponse<AiDocument[]>> {
  const response: AxiosResponse<ApiResponse<AiDocument[]>> =
    await apiClient.get("/ai-agent/documents", { params });
  return response.data;
}

/** GET /ai-agent/documents/:id — fetch one AI document by ID. */
export async function getAiDocumentById(
  id: number,
): Promise<ApiResponse<AiDocument>> {
  const response: AxiosResponse<ApiResponse<AiDocument>> = await apiClient.get(
    `/ai-agent/documents/${id}`,
  );
  return response.data;
}

/** POST /ai-agent/documents — upload a new AI document (multipart/form-data). */
export async function createAiDocument(
  payload: CreateAiDocumentPayload,
): Promise<ApiResponse<AiDocument>> {
  const formData = new FormData();
  formData.append("name", payload.name);
  formData.append("description", payload.description);
  formData.append("file", payload.file);

  const response: AxiosResponse<ApiResponse<AiDocument>> = await apiClient.post(
    "/ai-agent/documents",
    formData,
    { headers: { "Content-Type": "multipart/form-data" } },
  );
  return response.data;
}

/** PATCH /ai-agent/documents/:id — update metadata and/or replace the file. */
export async function updateAiDocument(
  id: number,
  payload: UpdateAiDocumentPayload,
): Promise<ApiResponse<AiDocument>> {
  if (payload.file) {
    const formData = new FormData();
    if (payload.name !== undefined) formData.append("name", payload.name);
    if (payload.description !== undefined) {
      formData.append("description", payload.description);
    }
    formData.append("file", payload.file);

    const response: AxiosResponse<ApiResponse<AiDocument>> =
      await apiClient.patch(`/ai-agent/documents/${id}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
    return response.data;
  }

  const response: AxiosResponse<ApiResponse<AiDocument>> =
    await apiClient.patch(`/ai-agent/documents/${id}`, {
      name: payload.name,
      description: payload.description,
    });
  return response.data;
}

/** DELETE /ai-agent/documents/:id — delete a document and its stored file. */
export async function deleteAiDocument(id: number): Promise<ApiResponse<null>> {
  const response: AxiosResponse<ApiResponse<null>> = await apiClient.delete(
    `/ai-agent/documents/${id}`,
  );
  return response.data;
}
