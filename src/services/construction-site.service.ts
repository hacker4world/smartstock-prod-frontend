import {
  ConstructionSite,
  CreateConstructionSiteRequest,
  ListConstructionSiteRequest,
  PaginatedList,
  SuccessResponse,
  UpdateConstructionSiteRequest,
} from "@/models/ConstructionSite.model";
import { apiClient } from "./axios.client";
import { PaginatedAccounts } from "@/models/Account.model";
import {
  Task,
  CreateTaskRequest,
  UpdateTaskRequest,
  UpdateTaskStatusRequest,
} from "@/models/Task.model";

export async function createConstructionSite(
  data: CreateConstructionSiteRequest,
): Promise<SuccessResponse<ConstructionSite>> {
  const response = await apiClient.post<SuccessResponse<ConstructionSite>>(
    "/construction-sites",
    data,
  );
  return response.data;
}

export async function getAllConstructionSites(): Promise<
  SuccessResponse<ConstructionSite[]>
> {
  const response = await apiClient.get<SuccessResponse<ConstructionSite[]>>(
    "/construction-sites",
  );
  return response.data;
}

/**
 * GET /construction-sites/export/excel
 * Download every construction site as an Excel file.
 */
export function exportConstructionSitesToExcel() {
  return apiClient.get<Blob>("/construction-sites/export/excel", {
    responseType: "blob",
    timeout: 60000,
  });
}

/**
 * GET /construction-sites/:id/export/excel
 * Download the full history of a single construction site (information,
 * managers, exports, requests and returns) as an Excel file.
 */
export function exportConstructionSiteHistoryToExcel(siteId: number) {
  return apiClient.get<Blob>(`/construction-sites/${siteId}/export/excel`, {
    responseType: "blob",
    timeout: 60000,
  });
}

/**
 * Get a paginated, filtered list of construction sites.
 * POST /construction-sites/list
 */
export async function getFilteredConstructionSites(
  params: ListConstructionSiteRequest,
): Promise<SuccessResponse<PaginatedList<ConstructionSite>>> {
  const response = await apiClient.post<
    SuccessResponse<PaginatedList<ConstructionSite>>
  >("/construction-sites/list", params);
  return response.data;
}

/**
 * Get a single construction site by ID.
 * GET /construction-sites/:id
 */
export async function getConstructionSite(
  id: number,
): Promise<SuccessResponse<ConstructionSite>> {
  const response = await apiClient.get<SuccessResponse<ConstructionSite>>(
    `/construction-sites/${id}`,
  );
  return response.data;
}

/**
 * Update an existing construction site.
 * PATCH /construction-sites/:id
 */
export async function updateConstructionSite(
  id: number,
  data: UpdateConstructionSiteRequest,
): Promise<SuccessResponse<ConstructionSite>> {
  const response = await apiClient.patch<SuccessResponse<ConstructionSite>>(
    `/construction-sites/${id}`,
    data,
  );
  return response.data;
}

/**
 * Delete a construction site by ID.
 * DELETE /construction-sites/:id
 */
export async function deleteConstructionSite(
  id: number,
): Promise<SuccessResponse<null>> {
  const response = await apiClient.delete<SuccessResponse<null>>(
    `/construction-sites/${id}`,
  );
  return response.data;
}

export interface PaginatedResponse<T> {
  success: boolean;
  message: string;
  data: {
    items: T[];
    total: number;
    page: number;
    pageSize: number;
  };
}

export const getSiteExports = (
  siteId: number,
  page: number,
  pageSize: number,
): Promise<PaginatedResponse<any>> => {
  return apiClient
    .get(`/construction-sites/${siteId}/exports`, {
      params: { page, pageSize },
    })
    .then((res) => res.data);
};

export const getSiteReturns = (
  siteId: number,
  page: number,
  pageSize: number,
): Promise<PaginatedResponse<any>> => {
  return apiClient
    .get(`/construction-sites/${siteId}/returns`, {
      params: { page, pageSize },
    })
    .then((res) => res.data);
};

export const getSiteRequests = (
  siteId: number,
  page: number,
  pageSize: number,
): Promise<PaginatedResponse<any>> => {
  return apiClient
    .get(`/construction-sites/${siteId}/requests`, {
      params: { page, pageSize },
    })
    .then((res) => res.data);
};

// ── Tasks ────────────────────────────────────────────

/**
 * Get all tasks (no pagination).
 * GET /tasks
 */
export async function getAllTasks(): Promise<SuccessResponse<Task[]>> {
  const response = await apiClient.get<SuccessResponse<Task[]>>("/tasks");
  return response.data;
}

/**
 * Get all tasks belonging to a project.
 * GET /tasks/project/:projectId
 */
export async function getTasksByProject(
  projectId: number,
): Promise<SuccessResponse<Task[]>> {
  const response = await apiClient.get<SuccessResponse<Task[]>>(
    `/tasks/project/${projectId}`,
  );
  return response.data;
}

/**
 * Get all tasks belonging to any project of a construction site.
 * GET /tasks/site/:siteId
 */
export async function getTasksBySite(
  siteId: number,
): Promise<SuccessResponse<Task[]>> {
  const response = await apiClient.get<SuccessResponse<Task[]>>(
    `/tasks/site/${siteId}`,
  );
  return response.data;
}

/**
 * Create a task.
 * POST /tasks
 */
export async function createTask(
  data: CreateTaskRequest,
): Promise<SuccessResponse<Task>> {
  const response = await apiClient.post<SuccessResponse<Task>>(
    "/tasks",
    data,
  );
  return response.data;
}

/**
 * Update a task's name.
 * PATCH /tasks/:id
 */
export async function updateTask(
  id: number,
  data: UpdateTaskRequest,
): Promise<SuccessResponse<Task>> {
  const response = await apiClient.patch<SuccessResponse<Task>>(
    `/tasks/${id}`,
    data,
  );
  return response.data;
}

/**
 * Update a task's status.
 * PATCH /tasks/:id/status
 */
export async function updateTaskStatus(
  id: number,
  data: UpdateTaskStatusRequest,
): Promise<SuccessResponse<Task>> {
  const response = await apiClient.patch<SuccessResponse<Task>>(
    `/tasks/${id}/status`,
    data,
  );
  return response.data;
}

/**
 * Delete a task.
 * DELETE /tasks/:id
 */
export async function deleteTask(
  id: number,
): Promise<SuccessResponse<null>> {
  const response = await apiClient.delete<SuccessResponse<null>>(`/tasks/${id}`);
  return response.data;
}
