import { Account } from "./Account.model";

export interface SuccessResponse<T> {
  message: string;
  data: T;
}

export type ConstructionSiteStatus =
  | "not_started"
  | "in_progress"
  | "completed";

export type ConstructionSiteLocationType = "manual" | "map";

/** The ConstructionSite entity shape as returned by the API */
export interface ConstructionSite {
  id: number;
  name: string;
  address: string;
  locationType: ConstructionSiteLocationType;
  lat: number | null;
  long: number | null;
  status: ConstructionSiteStatus;
  completedAt: string | null;
  managers: Account[];
  createdAt: string;
  updatedAt: string;
}

/** Paginated list shape returned by findFiltered */
export interface PaginatedList<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  lastPage: boolean;
}

// ---------------------------------------------------------------------------
// Request DTOs (mirroring the backend validation DTOs for client-side use)
// ---------------------------------------------------------------------------

export interface CreateConstructionSiteRequest {
  name: string;
  address: string;
  locationType?: ConstructionSiteLocationType;
  lat?: number | null;
  long?: number | null;
  managerIds: number[];
}

export interface UpdateConstructionSiteRequest {
  name?: string;
  address?: string;
  locationType?: ConstructionSiteLocationType;
  lat?: number | null;
  long?: number | null;
  managerIds?: number[];
  status?: ConstructionSiteStatus;
}

export interface ConstructionSiteFilters {
  name?: string;
  address?: string;
  managerId?: number;
  status?: ConstructionSiteStatus;
}

/** Keys of the advanced (non-search) construction site filters. */
export type SiteAdvancedFilterKey = "address" | "managerId" | "status";

/** Human readable labels for the active advanced filter chips. */
export type SiteFilterLabels = Partial<Record<SiteAdvancedFilterKey, string>>;

export interface ListConstructionSiteRequest {
  page?: number;
  pageSize?: number;
  filters?: ConstructionSiteFilters;
}
