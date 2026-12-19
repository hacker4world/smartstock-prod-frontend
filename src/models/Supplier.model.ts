export type SupplierLocationType = "manual" | "map";

export interface SupplierModel {
  id: number;
  name: string;
  contact: string;
  address: string | null;
  locationType: SupplierLocationType;
  lat: number | null;
  long: number | null;
  createdAt: string;
  updatedAt: string;
}

/** Lightweight supplier option used to populate select inputs (id + name only) */
export interface SupplierOption {
  id: number;
  name: string;
}

export interface SupplierFilters {
  name?: string;
  contact?: string;
  address?: string;
}

export interface ListSupplierRequest {
  page?: number;
  pageSize?: number;
  filters?: SupplierFilters;
}

export interface CreateSupplierRequest {
  name: string;
  contact: string;
  address?: string;
  locationType?: SupplierLocationType;
  lat?: number | null;
  long?: number | null;
}

export interface UpdateSupplierRequest {
  name?: string;
  contact?: string;
  address?: string;
  locationType?: SupplierLocationType;
  lat?: number | null;
  long?: number | null;
}
