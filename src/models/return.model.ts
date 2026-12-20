export interface ReturnEntity {
  id: number;
  date: string;
  observation?: string;
  confirmed: boolean;
  constructionSite?: {
    id: number;
    name: string;
  } | null;
  constructionSiteName?: string | null;
  account?: {
    id: number;
    firstname: string;
    lastname: string;
  } | null;
  transporterName: string;
  transporterMatricule: string;
  bonRetour: string;
  returnItems?: ReturnItemEntity[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ReturnItemEntity {
  id: number;
  returnedStock: number;
  reason?: string;
  product: {
    id: number;
    name: string;
  };
}

export interface ReturnFilters {
  observation?: string;
  confirmed?: boolean;
  dateFrom?: string;
  dateTo?: string;
  constructionSiteId?: number;
  accountId?: number;
  productId?: number;
}

/** Keys of the advanced (non-search) return filters. */
export type ReturnAdvancedFilterKey =
  | "constructionSiteId"
  | "dateFrom"
  | "dateTo"
  | "productId"
  | "accountId";

/** Human readable labels for the active advanced filter chips. */
export type ReturnFilterLabels = Partial<
  Record<ReturnAdvancedFilterKey, string>
>;

export interface ListReturnDto {
  page?: number;
  pageSize?: number;
  filters?: ReturnFilters;
}

export const RETURN_REASONS = [
  { id: "casse", label: "Cassé / Endommagé" },
  { id: "non_compatible", label: "Non compatible" },
  { id: "defectueux", label: "Défectueux" },
  { id: "exces", label: "Excédent / Non utilisé" },
  { id: "fin_mission", label: "Fin de mission" },
  { id: "autre", label: "Autre raison" },
] as const;

export interface CreateReturnItemDto {
  productId: number;
  returnedStock: number;
  reason?: string;
}

export interface CreateReturnDto {
  date: string;
  observation?: string;
  constructionSiteId: number;
  accountId: number;
  returnItems: CreateReturnItemDto[];
}

export interface PaginatedReturns {
  items: ReturnEntity[];
  total: number;
  page: number;
  pageSize: number;
  lastPage: boolean;
}
