export interface Family {
  id: number;
  name: string;
  subfamilies?: Subfamily[];
  createdAt: string;
  updatedAt: string;
}

export interface FamilyFilters {
  name?: string;
}

export interface ListFamilyRequest {
  page?: number;
  pageSize?: number;
  filters?: FamilyFilters;
}

export interface Subfamily {
  id: number;
  name: string;
  familyId?: number;
  categories?: Category[];
  createdAt: string;
  updatedAt: string;
}

export interface SubfamilyFilters {
  name?: string;
  familyId?: number;
}

export interface ListSubfamilyRequest {
  page?: number;
  pageSize?: number;
  filters?: SubfamilyFilters;
}

export interface Category {
  id: number;
  name: string;
  subfamilyId?: number;
  createdAt: string;
  updatedAt: string;
}

// ─── Request DTOs ─────────────────────────────────────────────────
export interface CreateFamilyDto {
  name: string;
}

export interface UpdateFamilyDto {
  name?: string;
}

export interface CreateSubfamilyDto {
  name: string;
  familyId: number;
}

export interface UpdateSubfamilyDto {
  name?: string;
  familyId?: number;
}

export interface CreateCategoryDto {
  name: string;
  subfamilyId: number;
}

export interface UpdateCategoryDto {
  name?: string;
  subfamilyId?: number;
}

export interface CategoryFilters {
  name?: string;
  subfamilyId?: number;
}

export interface ListCategoryRequest {
  page?: number;
  pageSize?: number;
  filters?: CategoryFilters;
}