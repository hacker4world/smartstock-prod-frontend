export interface PurchaseRequestEntity {
  id: number;
  date: string;
  observation?: string;
  confirmed: boolean;
  demandeAchat?: string | null;
  purchaseRequestItems?: Array<{
    id: number;
    desiredStock: number;
    product: {
      id: number;
      name: string;
      unit?: { id: number; name: string } | null;
    };
  }>;
  createdAt?: string;
  updatedAt?: string;
}

export type PurchaseRequestAdvancedFilterKey =
  | "dateFrom"
  | "dateTo"
  | "productId";

export type PurchaseRequestFilterLabels = Partial<
  Record<PurchaseRequestAdvancedFilterKey, string>
>;

export interface PurchaseRequestFilters {
  observation?: string;
  confirmed?: boolean;
  dateFrom?: string;
  dateTo?: string;
  productId?: number;
  accountId?: number;
}

export interface ListPurchaseRequestDto {
  page?: number;
  pageSize?: number;
  filters?: PurchaseRequestFilters;
}

export interface CreatePurchaseRequestItemDto {
  productId: number;
  desiredStock: number;
}

export interface CreatePurchaseRequestDto {
  date: string;
  observation?: string;
  purchaseRequestItems: CreatePurchaseRequestItemDto[];
}

export interface PaginatedPurchaseRequests {
  items: PurchaseRequestEntity[];
  total: number;
  page: number;
  pageSize: number;
  lastPage: boolean;
}
