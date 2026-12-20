import { CategoryModel } from "./Category.model";
import { SupplierModel } from "./Supplier.model";
import { TvaModel } from "./Tva.model";
import { UnitModel } from "./Unit.model";
import { WarehouseModel } from "./Warehouse.model";

// ──────────────────────────────────────────────
// API Response Entity (nested objects)
// ──────────────────────────────────────────────
export interface ProductWarehouseStock {
  productId: number;
  warehouseId: number;
  stock: number;
  warehouse: WarehouseModel | null;
}

export interface Product {
  id: number;
  name: string;
  stock: number;
  minimumStock: number;
  averagePrice: number;
  unit: UnitModel | null;
  warehouseStocks: ProductWarehouseStock[];
  category: CategoryModel | null;
  tva?: TvaModel | null;
  createdAt: string;
  updatedAt: string;
  suppliers: SupplierModel[];
}

/** Lightweight product option used to populate select inputs (with linked warehouses) */
export interface ProductOption {
  id: number;
  name: string;
  warehouseStocks?: {
    warehouseId: number;
    stock: number;
    warehouse: { id: number; name: string } | null;
  }[];
}

/** Aggregated counts used by the product list dashboard cards */
export interface ProductStats {
  totalProducts: number;
  limitedStockProducts: number;
  outOfStockProducts: number;
}

// ──────────────────────────────────────────────
// Filters (matches backend ProductFilters DTO)
// ──────────────────────────────────────────────
export type StockTypeFilter = "" | "limited" | "out_of_stock";

export interface ProductFilters {
  name?: string;
  stock?: number;
  minimumStock?: number;
  averagePrice?: number;
  unitId?: number;
  warehouseId?: number;
  categoryId?: number;
  supplierId?;
  stockType?: "limited" | "out_of_stock";
}

export interface ArticleWarehouseStock {
  warehouseId: number;
  warehouseName: string;
  stock: number;
}

export interface ArticleModel {
  id: number;
  name: string;
  currentStock: number;
  minimumStock: number; // ← ADD
  averagePrice: number;
  warehouses: ArticleWarehouseStock[];
  unitId: number | null;
  unitName: string | null;
  categoryId: number | null;
  categoryName: string | null;
  tvaId: number | null;
  tvaAmount: number | null;
  createdAt: string | null;
  updatedAt: string | null;
  suppliers: SupplierModel[];
}

export function productToArticleModel(product: Product): ArticleModel {
  return {
    id: product.id,
    name: product.name,
    currentStock: product.stock,
    minimumStock: product.minimumStock, // ← ADD
    averagePrice: product.averagePrice,
    warehouses: (product.warehouseStocks ?? []).map((entry) => ({
      warehouseId: entry.warehouseId ?? entry.warehouse?.id ?? 0,
      warehouseName: entry.warehouse?.name ?? "",
      stock: Number(entry.stock ?? 0),
    })),
    unitId: product.unit?.id ?? null,
    unitName: product.unit?.name ?? null,
    categoryId: product.category?.id ?? null,
    categoryName: product.category?.name ?? null,
    tvaId: product.tva?.id ?? null,
    tvaAmount:
      product.tva?.amount != null ? Number(product.tva.amount) : null,
    createdAt: product.createdAt ?? null,
    updatedAt: product.updatedAt ?? null,
    suppliers: product.suppliers ?? [],
  };
}

// ──────────────────────────────────────────────
// Request DTOs
// ──────────────────────────────────────────────
export interface CreateProductRequest {
  name: string;
  minimumStock: number;
  unitId: number;
  warehouseIds: number[];
  categoryId: number;
  tvaId: number;
}

export interface UpdateProductRequest {
  name?: string;
  minimumStock?: number;
  unitId?: number;
  warehouseIds?: number[];
  categoryId?: number;
  tvaId?: number;
}

export interface ListProductRequest {
  page?: number;
  pageSize?: number;
  filters?: ProductFilters;
}
