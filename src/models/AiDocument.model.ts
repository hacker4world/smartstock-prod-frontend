export interface AiDocument {
  id: number;
  name: string;
  description: string;
  filePath: string;
  originalName: string;
  mimeType: string;
  size: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAiDocumentPayload {
  name: string;
  description: string;
  file: File;
}

export interface UpdateAiDocumentPayload {
  name?: string;
  description?: string;
  file?: File;
}

export interface ListAiDocumentsParams {
  search?: string;
}
