export type TaskStatus = "pending" | "in_progress" | "completed";

/** The Task entity shape as returned by the API */
export interface Task {
  id: number;
  name: string;
  description?: string;
  startDate: string;
  deadline: string;
  status: TaskStatus;
  constructionSiteId: number;
  createdAt: string;
}

export interface CreateTaskRequest {
  name: string;
  description?: string;
  startDate: string;
  deadline: string;
  constructionSiteId: number;
}

export interface UpdateTaskRequest {
  name: string;
}

export interface UpdateTaskStatusRequest {
  status: TaskStatus;
}
