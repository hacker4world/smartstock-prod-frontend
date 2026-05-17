import {
  CreateExportDto,
  ExportEntity,
  ListExportDto,
  PaginatedExports,
  SuccessResponse,
  UpdateExportDto,
} from "@/models/export.model";
import { apiClient } from "./axios.client";

const BASE_PATH = "/exports";

export async function createExport(
  dto: CreateExportDto,
): Promise<SuccessResponse<ExportEntity>> {
  const { data } = await apiClient.post<SuccessResponse<ExportEntity>>(
    BASE_PATH,
    dto,
  );
  return data;
}

/**
 * Get all exports (no pagination).
 * GET /exports
 */
export async function findAllExports(): Promise<
  SuccessResponse<ExportEntity[]>
> {
  const { data } =
    await apiClient.get<SuccessResponse<ExportEntity[]>>(BASE_PATH);
  return data;
}

/**
 * Get paginated & filtered exports.
 * POST /exports/list
 */
export async function findFilteredExports(
  dto: ListExportDto,
): Promise<SuccessResponse<PaginatedExports>> {
  const { data } = await apiClient.post<SuccessResponse<PaginatedExports>>(
    `${BASE_PATH}/list`,
    dto,
  );
  return data;
}

/**
 * Get a single export by ID.
 * GET /exports/:id
 */
export async function findOneExport(
  id: number,
): Promise<SuccessResponse<ExportEntity>> {
  const { data } = await apiClient.get<SuccessResponse<ExportEntity>>(
    `${BASE_PATH}/${id}`,
  );
  return data;
}

/**
 * Update an export (only if not confirmed).
 * PATCH /exports/:id
 */
export async function updateExport(
  id: number,
  dto: UpdateExportDto,
): Promise<SuccessResponse<ExportEntity>> {
  const { data } = await apiClient.patch<SuccessResponse<ExportEntity>>(
    `${BASE_PATH}/${id}`,
    dto,
  );
  return data;
}

/**
 * Confirm an export (deducts stock and locks the record).
 * PATCH /exports/:id/confirm
 */
export async function confirmExport(
  id: number,
): Promise<SuccessResponse<ExportEntity>> {
  const { data } = await apiClient.patch<SuccessResponse<ExportEntity>>(
    `${BASE_PATH}/${id}/confirm`,
  );
  return data;
}

/**
 * Delete an export (only if not confirmed).
 * DELETE /exports/:id
 */
export async function removeExport(id: number): Promise<SuccessResponse<null>> {
  const { data } = await apiClient.delete<SuccessResponse<null>>(
    `${BASE_PATH}/${id}`,
  );
  return data;
}
