import { beforeEach, describe, expect, it, vi } from "vitest";

const { apiClient } = vi.hoisted(() => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock("@/services/axios.client", () => ({ apiClient }));

import { getProductOptions, productClient } from "@/services/product.service";
import type { CreateProductRequest } from "@/models/Product.model";

const createPayload: CreateProductRequest = {
  name: "Ciment",
  minimumStock: 5,
  unitId: 1,
  warehouseIds: [2, 4],
  categoryId: 3,
  tvaId: 7,
};

describe("product service — API contract", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "log").mockImplementation(() => {});
  });

  it("creates a product with POST /products", async () => {
    const response = { data: { message: "ok", data: { id: 1 } } };
    apiClient.post.mockResolvedValue(response);

    await expect(productClient.create(createPayload)).resolves.toBe(response);
    expect(apiClient.post).toHaveBeenCalledWith("/products", createPayload);
  });

  it("lists products with POST /products/list", async () => {
    const request = { page: 1, pageSize: 20 };
    const response = { data: { message: "ok", data: { items: [] } } };
    apiClient.post.mockResolvedValue(response);

    await expect(productClient.getFiltered(request)).resolves.toBe(response);
    expect(apiClient.post).toHaveBeenCalledWith("/products/list", request);
  });

  it("loads stats with GET /products/stats", async () => {
    const response = {
      data: {
        message: "ok",
        data: { totalProducts: 1, limitedStockProducts: 0, outOfStockProducts: 0 },
      },
    };
    apiClient.get.mockResolvedValue(response);

    await productClient.getStats();
    expect(apiClient.get).toHaveBeenCalledWith("/products/stats");
  });

  it("loads a single product with GET /products/:id", async () => {
    const response = { data: { message: "ok", data: { id: 7 } } };
    apiClient.get.mockResolvedValue(response);

    await expect(productClient.getById(7)).resolves.toBe(response);
    expect(apiClient.get).toHaveBeenCalledWith("/products/7");
  });

  it("updates a product with PATCH /products/:id", async () => {
    const response = { data: { message: "ok", data: { id: 7 } } };
    apiClient.patch.mockResolvedValue(response);

    await productClient.update(7, { name: "Ciment gris" });
    expect(apiClient.patch).toHaveBeenCalledWith("/products/7", {
      name: "Ciment gris",
    });
  });

  it("deletes a product with DELETE /products/:id", async () => {
    const response = { data: { message: "ok", data: null } };
    apiClient.delete.mockResolvedValue(response);

    await expect(productClient.delete(7)).resolves.toBe(response);
    expect(apiClient.delete).toHaveBeenCalledWith("/products/7");
  });

  it("loads lightweight options with GET /products/options", async () => {
    const payload = {
      message: "ok",
      data: [
        { id: 1, name: "Ciment" },
        { id: 2, name: "Sable" },
      ],
    };
    apiClient.get.mockResolvedValue({ data: payload });

    await expect(getProductOptions()).resolves.toEqual(payload);
    expect(apiClient.get).toHaveBeenCalledWith("/products/options");
  });
});
