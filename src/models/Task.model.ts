import type { ProjectStatus } from "./Project.model";

export type TaskStatus = "pending" | "in_progress" | "completed";

/** The Task entity shape as returned by the API */
export interface Task {
  id: number;
  name: string;
  description?: string;
  startDate: string;
  deadline: string;
  status: TaskStatus;
  projectId: number;
  project?: {
    id: number;
    name: string;
    status: ProjectStatus;
    constructionSiteId?: number;
  } | null;
  createdAt: string;
}

export interface CreateTaskRequest {
  name: string;
  description?: string;
  startDate: string;
  deadline: string;
  projectId: number;
}

export interface UpdateTaskRequest {
  name: string;
}

export interface UpdateTaskStatusRequest {
  status: TaskStatus;
}
