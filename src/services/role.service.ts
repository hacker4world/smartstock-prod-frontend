import { ApiResponse } from "@/models/global.model";
import {
  CreateRoleRequest,
  RoleResponse,
  UpdateRoleRequest,
} from "@/models/Role.model";
import { AxiosResponse } from "axios";
import { apiClient } from "./axios.client";

/**
 * Create a new role with specific permissions.
 */
export async function createRole(
  data: CreateRoleRequest,
): Promise<ApiResponse<RoleResponse>> {
  const response: AxiosResponse<ApiResponse<RoleResponse>> =
    await apiClient.post("/roles", data);
  return response.data;
}

/**
 * Retrieve all roles.
 */
export async function getAllRoles(): Promise<ApiResponse<RoleResponse[]>> {
  const response: AxiosResponse<ApiResponse<RoleResponse[]>> =
    await apiClient.get("/roles");
  return response.data;
}

/**
 * Retrieve a single role by its ID.
 */
export async function getRoleById(
  id: number,
): Promise<ApiResponse<RoleResponse>> {
  const response: AxiosResponse<ApiResponse<RoleResponse>> =
    await apiClient.get(`/roles/${id}`);
  return response.data;
}

/**
 * Update an existing role.
 */
export async function updateRole(
  id: number,
  data: UpdateRoleRequest,
): Promise<ApiResponse<RoleResponse>> {
  const response: AxiosResponse<ApiResponse<RoleResponse>> =
    await apiClient.patch(`/roles/${id}`, data);
  return response.data;
}

/**
 * Delete a role by its ID.
 */
export async function deleteRole(id: number): Promise<ApiResponse<null>> {
  const response: AxiosResponse<ApiResponse<null>> = await apiClient.delete(
    `/roles/${id}`,
  );
  return response.data;
}
