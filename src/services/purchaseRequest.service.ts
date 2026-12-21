import {
  CreatePurchaseRequestDto,
  ListPurchaseRequestDto,
  PaginatedPurchaseRequests,
  PurchaseRequestEntity,
} from "@/models/purchaseRequest.model";
import { apiClient } from "./axios.client";
import { SuccessResponse } from "@/models/Account.model";

const BASE_PATH = "/purchase-requests";

export async function findFilteredPurchaseRequests(
  dto: ListPurchaseRequestDto,
): Promise<SuccessResponse<PaginatedPurchaseRequests>> {
  const { data } = await apiClient.post<
    SuccessResponse<PaginatedPurchaseRequests>
  >(`${BASE_PATH}/list`, dto);
  return data;
}

export async function createPurchaseRequest(
  dto: CreatePurchaseRequestDto,
): Promise<SuccessResponse<PurchaseRequestEntity>> {
  const { data } = await apiClient.post<SuccessResponse<PurchaseRequestEntity>>(
    BASE_PATH,
    dto,
  );
  return data;
}

export async function removePurchaseRequest(
  id: number,
): Promise<SuccessResponse<null>> {
  const { data } = await apiClient.delete<SuccessResponse<null>>(
    `${BASE_PATH}/${id}`,
  );
  return data;
}

export async function confirmPurchaseRequest(
  id: number,
): Promise<SuccessResponse<PurchaseRequestEntity>> {
  const { data } = await apiClient.patch<
    SuccessResponse<PurchaseRequestEntity>
  >(`${BASE_PATH}/${id}/confirm`);
  return data;
}

export async function findPurchaseRequestById(
  id: number,
): Promise<SuccessResponse<PurchaseRequestEntity>> {
  const { data } = await apiClient.get<SuccessResponse<PurchaseRequestEntity>>(
    `${BASE_PATH}/${id}`,
  );
  return data;
}

/** GET /purchase-requests/export/excel — Download every purchase request as an Excel file */
export function exportPurchaseRequestsToExcel() {
  return apiClient.get<Blob>(`${BASE_PATH}/export/excel`, {
    responseType: "blob",
    timeout: 60000,
  });
}
