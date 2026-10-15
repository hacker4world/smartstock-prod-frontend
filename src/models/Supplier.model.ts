export interface SupplierModel {
  id: number;
  name: string;
  contact: string;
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
}

export interface ListSupplierRequest {
  page?: number;
  pageSize?: number;
  filters?: SupplierFilters;
}

export interface CreateSupplierRequest {
  name: string;
  contact: string;
}

export interface UpdateSupplierRequest {
  name?: string;
  contact?: string;
}
