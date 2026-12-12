import { ApiResponse, PaginatedData } from "@/models/global.model";
import { apiClient } from "./axios.client";
import {
  Product,
  ProductOption,
  ProductStats,
  CreateProductRequest,
  UpdateProductRequest,
  ListProductRequest,
} from "@/models/Product.model.ts";

const BASE_PATH = "/products";

export const productClient = {
  /** POST /products — Create a new product */
  create(data: CreateProductRequest) {
    return apiClient.post<ApiResponse<Product>>(BASE_PATH, data);
  },

  /** GET /products — Retrieve all products */
  getAll() {
    return apiClient.get<ApiResponse<Product[]>>(BASE_PATH);
  },

  /** POST /products/list — Paginated, filtered product listing */
  getFiltered(data: ListProductRequest) {
    return apiClient.post<ApiResponse<PaginatedData<Product>>>(
      `${BASE_PATH}/list`,
      data,
    );
  },

  /** GET /products/stats — Aggregated counts for the dashboard cards */
  getStats() {
    return apiClient.get<ApiResponse<ProductStats>>(`${BASE_PATH}/stats`);
  },

  /** GET /products/export/excel — Download every product as an Excel file */
  exportToExcel() {
    return apiClient.get<Blob>(`${BASE_PATH}/export/excel`, {
      responseType: "blob",
      timeout: 60000,
    });
  },

  /** GET /products/:id — Retrieve a single product by ID */
  getById(id: number) {
    return apiClient.get<ApiResponse<Product>>(`${BASE_PATH}/${id}`);
  },

  /** PATCH /products/:id — Update a product */
  update(id: number, data: UpdateProductRequest) {
    return apiClient.patch<ApiResponse<Product>>(`${BASE_PATH}/${id}`, data);
  },

  /** DELETE /products/:id — Delete a product */
  delete(id: number) {
    return apiClient.delete<ApiResponse<null>>(`${BASE_PATH}/${id}`);
  },
};

/** GET /products/options — Retrieve every product's id and name only, no pagination, no relations */
export async function getProductOptions(): Promise<
  ApiResponse<ProductOption[]>
> {
  const response = await apiClient.get<ApiResponse<ProductOption[]>>(
    `${BASE_PATH}/options`,
  );
  return response.data;
}
