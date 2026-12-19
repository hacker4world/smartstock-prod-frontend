import { ApiResponse } from "@/models/global.model";
import {
  CreateTvaRequest,
  TvaResponse,
  UpdateTvaRequest,
} from "@/models/Tva.model";
import { AxiosResponse } from "axios";
import { apiClient } from "./axios.client";

export async function createTva(
  data: CreateTvaRequest,
): Promise<ApiResponse<TvaResponse>> {
  const response: AxiosResponse<ApiResponse<TvaResponse>> =
    await apiClient.post("/tva", data);
  return response.data;
}

/**
 * Retrieve all TVA rates (not paginated).
 */
export async function getAllTva(): Promise<ApiResponse<TvaResponse[]>> {
  const response: AxiosResponse<ApiResponse<TvaResponse[]>> =
    await apiClient.get("/tva");
  return response.data;
}

export async function getTvaById(id: number): Promise<ApiResponse<TvaResponse>> {
  const response: AxiosResponse<ApiResponse<TvaResponse>> =
    await apiClient.get(`/tva/${id}`);
  return response.data;
}

export async function updateTva(
  id: number,
  data: UpdateTvaRequest,
): Promise<ApiResponse<TvaResponse>> {
  const response: AxiosResponse<ApiResponse<TvaResponse>> =
    await apiClient.patch(`/tva/${id}`, data);
  return response.data;
}

export async function deleteTva(id: number): Promise<ApiResponse<null>> {
  const response: AxiosResponse<ApiResponse<null>> = await apiClient.delete(
    `/tva/${id}`,
  );
  return response.data;
}
