// ============================================================
// Import/Export Module - DTOs (TypeScript interfaces)
// These mirror the backend's class-validator DTOs for frontend use
// ============================================================

import { Account } from "./Account.model";
import { ProductWarehouseStock } from "./Product.model";
import { WarehouseModel } from "./Warehouse.model";

// ---------- Request DTOs ----------

export interface ImportItemWarehouseStockDto {
  warehouseId: number;
  enteredStock: number;
}

export interface CreateImportItemDto {
  productId: number;
  unitPrice: number;
  warehouseStocks: ImportItemWarehouseStockDto[];
}

export interface CreateImportDto {
  date: string; // ISO date string (e.g. "2024-01-15")
  observation?: string;
  supplierId: number;
  manufacturerId: number;
  importItems?: CreateImportItemDto[];
  accountId: number;
}

export interface UpdateImportItemDto {
  id?: number;
  productId: number;
  unitPrice: number;
  warehouseStocks: ImportItemWarehouseStockDto[];
}

export interface UpdateImportDto {
  date?: string;
  observation?: string;
  confirmed?: boolean;
  supplierId?: number;
  manufacturerId?: number;
  importItems?: UpdateImportItemDto[];
}

export interface ImportFilters {
  observation?: string;
  supplierId?: number;
  manufacturerId?: number;
  confirmed?: boolean;
  dateFrom?: string;
  dateTo?: string;
  accountId?: number; // <-- NEW

  // --- Filters on ImportItem ---
  productId?: number;
  warehouseId?: number;
  unitPriceFrom?: number;
  unitPriceTo?: number;
  enteredStockFrom?: number;
  enteredStockTo?: number;
}

export type ImportAdvancedFilterKey =
  | "supplierId"
  | "manufacturerId"
  | "dateFrom"
  | "dateTo"
  | "productId"
  | "warehouseId"
  | "unitPriceFrom"
  | "unitPriceTo"
  | "enteredStockFrom"
  | "enteredStockTo"
  | "accountId";

export type ImportFilterLabels = Partial<
  Record<ImportAdvancedFilterKey, string>
>;

export interface ImportStats {
  totalImports: number;
  totalProducts: number;
  totalQuantity: number;
  totalValue: number;
}

export interface ListImportDto {
  page?: number;
  pageSize?: number;
  filters?: ImportFilters;
}

// ---------- Response DTOs ----------

export interface SuccessResponse<T> {
  message: string;
  data: T;
}

export interface SupplierResponse {
  id: number;
  name: string;
  contact: string;
  // ... other supplier fields as returned by the API
}

export interface ManufacturerResponse {
  id: number;
  name: string;
  contact: string;
  address: string;
  // ... other manufacturer fields
}

export interface ProductResponse {
  id: number;
  name: string;
  stock: number;
  averagePrice: number;
  warehouseStocks?: ProductWarehouseStock[];
  // ... other product fields
}

export interface ImportItemWarehouseStockResponse {
  id: number;
  warehouseId?: number | null;
  enteredStock: number;
  warehouse: WarehouseModel | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ImportItemResponse {
  id: number;
  unitPrice: number;
  product: ProductResponse;
  warehouseStocks: ImportItemWarehouseStockResponse[];
  createdAt: string;
  updatedAt: string;
}

export function getImportItemTotalStock(item: ImportItemResponse): number {
  return (item.warehouseStocks ?? []).reduce(
    (total, entry) => total + Number(entry.enteredStock ?? 0),
    0,
  );
}

export interface ImportResponse {
  id: number;
  date: string;
  observation: string;
  confirmed: boolean;
  bonDeCommande: string;
  bonDeLivraison: string;
  supplier: SupplierResponse | null;
  manufacturer: ManufacturerResponse | null;
  importItems: ImportItemResponse[];
  createdAt: string;
  updatedAt: string;
  account: Account | null;
}

export interface PaginatedImportsResponse {
  items: ImportResponse[];
  total: number;
  page: number;
  pageSize: number;
  lastPage: boolean;
}
