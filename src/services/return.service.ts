import { SuccessResponse } from "@/models/Account.model";
import { apiClient } from "./axios.client";
import {
  ReturnEntity,
  ListReturnDto,
  PaginatedReturns,
  CreateReturnDto,
} from "@/models/return.model";
import type { CreateHistoryReturnDto } from "@/models/siteAction.model";

const BASE_PATH = "/product-return";

export async function findFilteredReturns(
  dto: ListReturnDto,
): Promise<SuccessResponse<PaginatedReturns>> {
  const { data } = await apiClient.post<SuccessResponse<PaginatedReturns>>(
    `${BASE_PATH}/list`,
    dto,
  );
  return data;
}

export async function createReturn(
  dto: CreateReturnDto,
): Promise<SuccessResponse<ReturnEntity>> {
  const { data } = await apiClient.post<SuccessResponse<ReturnEntity>>(
    BASE_PATH,
    dto,
  );
  return data;
}

/** POST /product-return/history-actions — add an already-confirmed return to a completed site. */
export async function createReturnHistoryAction(
  dto: CreateHistoryReturnDto,
): Promise<SuccessResponse<ReturnEntity>> {
  const { data } = await apiClient.post<SuccessResponse<ReturnEntity>>(
    `${BASE_PATH}/history-actions`,
    dto,
  );
  return data;
}

export async function removeReturn(id: number): Promise<SuccessResponse<null>> {
  const { data } = await apiClient.delete<SuccessResponse<null>>(
    `${BASE_PATH}/${id}`,
  );
  return data;
}

// src/services/return.service.ts (add at the bottom)

export async function confirmReturn(
  id: number,
  dto: {
    items: { productId: number; restock: boolean }[];
    transporterName: string;
    transporterMatricule: string;
  },
): Promise<SuccessResponse<ReturnEntity>> {
  const { data } = await apiClient.patch<SuccessResponse<ReturnEntity>>(
    `${BASE_PATH}/${id}/confirm`,
    dto,
  );
  return data;
}

export async function findOneReturn(
  id: number,
): Promise<SuccessResponse<ReturnEntity>> {
  const { data } = await apiClient.get<SuccessResponse<ReturnEntity>>(
    `${BASE_PATH}/${id}`,
  );
  return data;
}

/** GET /product-return/export/excel — Download every return as an Excel file */
export function exportReturnsToExcel() {
  return apiClient.get<Blob>(`${BASE_PATH}/export/excel`, {
    responseType: "blob",
    timeout: 60000,
  });
}