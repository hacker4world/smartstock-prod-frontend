import {
  CreateProjectRequest,
  Project,
  ProjectOption,
  ProjectResponse,
  UpdateProjectRequest,
} from "@/models/Project.model";
import type { SuccessResponse } from "@/models/ConstructionSite.model";
import { apiClient } from "./axios.client";

/**
 * Create a project attached to a construction site.
 * POST /projects
 */
export async function createProject(
  data: CreateProjectRequest,
): Promise<ProjectResponse> {
  const response = await apiClient.post<ProjectResponse>("/projects", data);
  return response.data;
}

/**
 * Get all projects (optionally filtered by construction site).
 * GET /projects
 */
export async function getAllProjects(
  constructionSiteId?: number,
): Promise<SuccessResponse<Project[]>> {
  const response = await apiClient.get<SuccessResponse<Project[]>>(
    "/projects",
    {
      params:
        constructionSiteId !== undefined ? { constructionSiteId } : undefined,
    },
  );
  return response.data;
}

/**
 * Get the projects of a construction site.
 * GET /projects/site/:siteId
 */
export async function getProjectsByConstructionSite(
  siteId: number,
): Promise<SuccessResponse<Project[]>> {
  const response = await apiClient.get<SuccessResponse<Project[]>>(
    `/projects/site/${siteId}`,
  );
  return response.data;
}

/**
 * Get non-completed project options (id and name) for a construction site.
 * GET /projects/site/:siteId/options
 */
export async function getProjectOptionsByConstructionSite(
  siteId: number,
): Promise<SuccessResponse<ProjectOption[]>> {
  const response = await apiClient.get<SuccessResponse<ProjectOption[]>>(
    `/projects/site/${siteId}/options`,
  );
  return response.data;
}

/**
 * Update a project (name and/or status).
 * PATCH /projects/:id
 */
export async function updateProject(
  id: number,
  data: UpdateProjectRequest,
): Promise<ProjectResponse> {
  const response = await apiClient.patch<ProjectResponse>(
    `/projects/${id}`,
    data,
  );
  return response.data;
}

/**
 * Delete a project by ID.
 * DELETE /projects/:id
 */
export async function deleteProject(
  id: number,
): Promise<SuccessResponse<null>> {
  const response = await apiClient.delete<SuccessResponse<null>>(
    `/projects/${id}`,
  );
  return response.data;
}
