import { CategoryModel } from "./Category.model";
import { SupplierModel } from "./Supplier.model";
import { UnitModel } from "./Unit.model";
import { WarehouseModel } from "./Warehouse.model";

// ──────────────────────────────────────────────
// API Response Entity (nested objects)
// ──────────────────────────────────────────────
export interface Product {
  id: number;
  name: string;
  stock: number;
  minimumStock: number;
  averagePrice: number;
  unit: UnitModel | null;
  warehouse: WarehouseModel | null;
  category: CategoryModel | null;
  createdAt: string;
  updatedAt: string;
  suppliers: SupplierModel[];
}

/** Lightweight product option used to populate select inputs (id + name only) */
export interface ProductOption {
  id: number;
  name: string;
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

export interface ArticleModel {
  id: number;
  name: string;
  currentStock: number;
  minimumStock: number; // ← ADD
  averagePrice: number;
  warehouseId: number | null;
  warehouseName: string | null;
  unitId: number | null;
  unitName: string | null;
  categoryId: number | null;
  categoryName: string | null;
  suppliers: SupplierModel[];
}

export function productToArticleModel(product: Product): ArticleModel {
  return {
    id: product.id,
    name: product.name,
    currentStock: product.stock,
    minimumStock: product.minimumStock, // ← ADD
    averagePrice: product.averagePrice,
    warehouseId: product.warehouse?.id ?? null,
    warehouseName: product.warehouse?.name ?? null,
    unitId: product.unit?.id ?? null,
    unitName: product.unit?.name ?? null,
    categoryId: product.category?.id ?? null,
    categoryName: product.category?.name ?? null,
    suppliers: product.suppliers,
  };
}

// ──────────────────────────────────────────────
// Request DTOs
// ──────────────────────────────────────────────
export interface CreateProductRequest {
  name: string;
  minimumStock: number;
  unitId: number;
  warehouseId: number;
  categoryId: number;
}

export interface UpdateProductRequest {
  name?: string;
  minimumStock?: number;
  unitId?: number;
  warehouseId?: number;
  categoryId?: number;
}

export interface ListProductRequest {
  page?: number;
  pageSize?: number;
  filters?: ProductFilters;
}
