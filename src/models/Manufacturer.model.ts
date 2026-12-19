export type ManufacturerLocationType = "manual" | "map";

export interface ManufacturerModel {
  id: number;
  name: string;
  contact: string | null;
  address: string | null;
  locationType: ManufacturerLocationType;
  lat: number | null;
  long: number | null;
  createdAt: string;
  updatedAt: string;
}

/** Lightweight manufacturer option used to populate select inputs (id + name only) */
export interface ManufacturerOption {
  id: number;
  name: string;
}

export interface ManufacturerFilters {
  name?: string;
  contact?: string;
  address?: string;
}

export interface ListManufacturerRequest {
  page?: number;
  pageSize?: number;
  filters?: ManufacturerFilters;
}

export interface CreateManufacturerRequest {
  name: string;
  contact?: string;
  address?: string;
  locationType?: ManufacturerLocationType;
  lat?: number | null;
  long?: number | null;
}

export interface UpdateManufacturerRequest {
  name?: string;
  contact?: string;
  address?: string;
  locationType?: ManufacturerLocationType;
  lat?: number | null;
  long?: number | null;
}
