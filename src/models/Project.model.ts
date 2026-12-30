import type { SuccessResponse } from "./ConstructionSite.model";

export type ProjectStatus = "in_progress" | "completed";

/** The Project entity shape as returned by the API */
export interface Project {
  id: number;
  name: string;
  status: ProjectStatus;
  constructionSiteId: number;
  constructionSite?: {
    id: number;
    name: string;
  };
  createdAt: string;
  updatedAt: string;
}

/** Lightweight project representation used for selection inputs. */
export interface ProjectOption {
  id: number;
  name: string;
}

export interface CreateProjectRequest {
  name: string;
  constructionSiteId: number;
  status?: ProjectStatus;
}

export interface UpdateProjectRequest {
  name?: string;
  constructionSiteId?: number;
  status?: ProjectStatus;
}

export type ProjectListResponse = SuccessResponse<Project[]>;
export type ProjectResponse = SuccessResponse<Project>;
