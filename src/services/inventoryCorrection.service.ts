import { AxiosResponse } from "axios";
import { ApiResponse } from "@/models/global.model";
import {
  InventoryCorrection,
  InventoryCorrectionItem,
  InventoryCorrectionStatus,
  InventoryCorrectionSummary,
  StartInventoryCorrectionRequest,
} from "@/models/inventoryCorrection.model";
import { apiClient } from "./axios.client";

const BASE_PATH = "/inventory-corrections";

export async function getInventoryCorrections(
  status?: InventoryCorrectionStatus,
): Promise<ApiResponse<InventoryCorrectionSummary[]>> {
  const response: AxiosResponse<ApiResponse<InventoryCorrectionSummary[]>> =
    await apiClient.get(BASE_PATH, {
      params: status ? { status } : undefined,
    });
  return response.data;
}

export async function getInventoryCorrection(
  id: number,
): Promise<ApiResponse<InventoryCorrection>> {
  const response: AxiosResponse<ApiResponse<InventoryCorrection>> =
    await apiClient.get(`${BASE_PATH}/${id}`);
  return response.data;
}

export async function startInventoryCorrection(
  data: StartInventoryCorrectionRequest,
): Promise<ApiResponse<InventoryCorrection>> {
  const response: AxiosResponse<ApiResponse<InventoryCorrection>> =
    await apiClient.post(BASE_PATH, data);
  return response.data;
}

export async function updateInventoryCorrectionItem(
  correctionId: number,
  itemId: number,
  countedStock: number,
): Promise<ApiResponse<InventoryCorrectionItem>> {
  const response: AxiosResponse<ApiResponse<InventoryCorrectionItem>> =
    await apiClient.patch(`${BASE_PATH}/${correctionId}/items/${itemId}`, {
      countedStock,
    });
  return response.data;
}

export async function completeInventoryCorrection(
  id: number,
): Promise<ApiResponse<InventoryCorrection>> {
  const response: AxiosResponse<ApiResponse<InventoryCorrection>> =
    await apiClient.post(`${BASE_PATH}/${id}/complete`);
  return response.data;
}

export async function cancelInventoryCorrection(
  id: number,
): Promise<ApiResponse<InventoryCorrection>> {
  const response: AxiosResponse<ApiResponse<InventoryCorrection>> =
    await apiClient.post(`${BASE_PATH}/${id}/cancel`);
  return response.data;
}
