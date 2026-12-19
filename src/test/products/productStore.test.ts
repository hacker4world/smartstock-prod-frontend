import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Product } from "@/models/Product.model";

const { productClient } = vi.hoisted(() => ({
  productClient: {
    getFiltered: vi.fn(),
    getStats: vi.fn(),
  },
}));

vi.mock("@/services/product.service", () => ({ productClient }));

import { useProductStore } from "@/store/productStore";

const makeProduct = (overrides: Partial<Product> = {}): Product => ({
  id: 1,
  name: "Ciment",
  stock: 42,
  minimumStock: 10,
  averagePrice: 12.5,
  unit: { id: 1, name: "Kg" } as Product["unit"],
  warehouseStocks: [
    {
      productId: 1,
      warehouseId: 2,
      stock: 42,
      warehouse: { id: 2, name: "Dépôt A" },
    },
  ],
  category: { id: 3, name: "Matériaux" } as Product["category"],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  suppliers: [],
  ...overrides,
});

const listResponse = (
  items: Product[],
  overrides: Partial<{
    total: number;
    page: number;
    pageSize: number;
    lastPage: boolean;
  }> = {},
) => ({
  data: {
    message: "ok",
    data: {
      items,
      total: items.length,
      page: 1,
      pageSize: 20,
      lastPage: true,
      ...overrides,
    },
  },
});

const statsResponse = (totalProducts = 15) => ({
  data: {
    message: "ok",
    data: {
      totalProducts,
      limitedStockProducts: 3,
      outOfStockProducts: 1,
    },
  },
});

const axiosError = (message?: string, withResponse = true) => ({
  isAxiosError: true,
  response: withResponse ? { data: message ? { message } : {} } : undefined,
});

describe("product store", () => {
  beforeEach(() => {
    useProductStore.getState().reset();
    vi.clearAllMocks();
  });

  describe("listing", () => {
    it("loads the first page and maps API products into UI articles", async () => {
      productClient.getFiltered.mockResolvedValue(listResponse([makeProduct()]));

      await useProductStore.getState().fetchArticles(true);

      const state = useProductStore.getState();
      expect(productClient.getFiltered).toHaveBeenCalledWith({
        page: 1,
        pageSize: 20,
        filters: undefined,
      });
      expect(state.articles).toHaveLength(1);
      expect(state.articles[0]).toMatchObject({
        id: 1,
        name: "Ciment",
        currentStock: 42,
        minimumStock: 10,
        warehouses: [
          { warehouseId: 2, warehouseName: "Dépôt A", stock: 42 },
        ],
        unitId: 1,
        unitName: "Kg",
        categoryId: 3,
        categoryName: "Matériaux",
      });
      expect(state.total).toBe(1);
      expect(state.isLoading).toBe(false);
      expect(state.error).toBeNull();
    });

    it("exposes a loading flag while the request is in flight", async () => {
      let resolveRequest!: (value: unknown) => void;
      productClient.getFiltered.mockReturnValue(
        new Promise((resolve) => {
          resolveRequest = resolve;
        }),
      );

      const request = useProductStore.getState().fetchArticles(true);
      expect(useProductStore.getState().isLoading).toBe(true);

      resolveRequest(listResponse([makeProduct()]));
      await request;
      expect(useProductStore.getState().isLoading).toBe(false);
    });

    it("surfaces the API error message when the list request fails", async () => {
      productClient.getFiltered.mockRejectedValue(
        axiosError("Impossible de charger les produits"),
      );

      await useProductStore.getState().fetchArticles(true);

      expect(useProductStore.getState().error).toBe(
        "Impossible de charger les produits",
      );
      expect(useProductStore.getState().isLoading).toBe(false);
    });

    it("shows a network message when the server cannot be reached", async () => {
      productClient.getFiltered.mockRejectedValue(axiosError(undefined, false));

      await useProductStore.getState().fetchArticles(true);

      expect(useProductStore.getState().error).toContain(
        "connexion au serveur",
      );
    });

    it("loads the next page and appends results", async () => {
      productClient.getFiltered.mockResolvedValue(
        listResponse([makeProduct({ id: 2, name: "Sable" })], {
          page: 2,
          lastPage: true,
        }),
      );
      useProductStore.setState({ page: 1, lastPage: false });

      await useProductStore.getState().loadNextPage();

      expect(productClient.getFiltered).toHaveBeenCalledWith(
        expect.objectContaining({ page: 2 }),
      );
      expect(useProductStore.getState().page).toBe(2);
      expect(useProductStore.getState().lastPage).toBe(true);
    });

    it("does not request another page when already on the last page", async () => {
      useProductStore.setState({ page: 1, lastPage: true });

      await useProductStore.getState().loadNextPage();

      expect(productClient.getFiltered).not.toHaveBeenCalled();
    });

    it("loads the previous page", async () => {
      productClient.getFiltered.mockResolvedValue(listResponse([]));
      useProductStore.setState({ page: 3 });

      await useProductStore.getState().loadPreviousPage();

      expect(productClient.getFiltered).toHaveBeenCalledWith(
        expect.objectContaining({ page: 2 }),
      );
    });

    it("refreshes the list and the stats together", async () => {
      productClient.getFiltered.mockResolvedValue(listResponse([]));
      productClient.getStats.mockResolvedValue(statsResponse());

      await useProductStore.getState().refreshArticles();

      expect(productClient.getFiltered).toHaveBeenCalledWith(
        expect.objectContaining({ page: 1 }),
      );
      expect(productClient.getStats).toHaveBeenCalledTimes(1);
    });
  });

  describe("search and filters", () => {
    it("sends the search term as a name filter", async () => {
      productClient.getFiltered.mockResolvedValue(listResponse([]));
      useProductStore.getState().setSearchQuery("ciment");

      await useProductStore.getState().searchArticles();

      expect(productClient.getFiltered).toHaveBeenCalledWith({
        page: 1,
        pageSize: 20,
        filters: { name: "ciment" },
      });
      expect(useProductStore.getState().isFiltered).toBe(true);
    });

    it("converts advanced filter inputs to typed filters", async () => {
      productClient.getFiltered.mockResolvedValue(listResponse([]));
      const store = useProductStore.getState();
      store.setCurrentStockFilter("5");
      store.setMinimumStockFilter("2");
      store.setAveragePriceFilter("9.5");
      store.setUnitFilter("1");
      store.setWarehouseFilter("2");
      store.setCategoryFilter("3");

      await useProductStore.getState().applyFilters();

      expect(productClient.getFiltered).toHaveBeenCalledWith({
        page: 1,
        pageSize: 20,
        filters: {
          stock: 5,
          minimumStock: 2,
          averagePrice: 9.5,
          unitId: 1,
          warehouseId: 2,
          categoryId: 3,
        },
      });
    });

    it("clears advanced filters and the active search term", async () => {
      productClient.getFiltered.mockResolvedValue(listResponse([]));
      useProductStore.setState({ searchQuery: "sable" });
      useProductStore.getState().setUnitFilter("1");

      await useProductStore.getState().clearFilters();

      const state = useProductStore.getState();
      expect(state.unitFilter).toBe("");
      expect(state.searchQuery).toBe("");
      expect(state.isFiltered).toBe(false);
      expect(productClient.getFiltered).toHaveBeenCalledWith({
        page: 1,
        pageSize: 20,
        filters: undefined,
      });
    });
  });

  describe("stats", () => {
    it("stores stats returned by the API", async () => {
      productClient.getStats.mockResolvedValue(statsResponse(42));

      await useProductStore.getState().fetchStats();

      expect(useProductStore.getState().stats).toEqual({
        totalProducts: 42,
        limitedStockProducts: 3,
        outOfStockProducts: 1,
      });
    });

    it("keeps the last known stats when the stats request fails", async () => {
      const previous = {
        totalProducts: 10,
        limitedStockProducts: 1,
        outOfStockProducts: 0,
      };
      useProductStore.setState({ stats: previous });
      productClient.getStats.mockRejectedValue(new Error("offline"));

      await useProductStore.getState().fetchStats();

      expect(useProductStore.getState().stats).toEqual(previous);
      expect(useProductStore.getState().error).toBeNull();
    });
  });

  describe("local mutations", () => {
    it("prepends a created article and increments the total", () => {
      useProductStore.setState({
        articles: [],
        total: 0,
      });

      useProductStore.getState().addArticle({
        id: 9,
        name: "Brique",
        currentStock: 0,
        minimumStock: 5,
        averagePrice: 0,
        warehouses: [],
        unitId: null,
        unitName: null,
        categoryId: null,
        categoryName: null,
        tvaId: null,
        tvaAmount: null,
        createdAt: null,
        updatedAt: null,
        suppliers: [],
      });

      const state = useProductStore.getState();
      expect(state.articles).toHaveLength(1);
      expect(state.total).toBe(1);
    });

    it("updates an existing article in place", () => {
      useProductStore.setState({
        articles: [
          {
            id: 9,
            name: "Brique",
            currentStock: 0,
            minimumStock: 5,
            averagePrice: 0,
            warehouses: [],
            unitId: null,
            unitName: null,
            categoryId: null,
            categoryName: null,
            tvaId: null,
            tvaAmount: null,
            createdAt: null,
            updatedAt: null,
            suppliers: [],
          },
        ],
      });

      useProductStore.getState().updateArticle(9, { name: "Brique creuse" });

      expect(useProductStore.getState().articles[0].name).toBe("Brique creuse");
    });

    it("removes an article and decrements the total", () => {
      useProductStore.setState({
        articles: [
          {
            id: 9,
            name: "Brique",
            currentStock: 0,
            minimumStock: 5,
            averagePrice: 0,
            warehouses: [],
            unitId: null,
            unitName: null,
            categoryId: null,
            categoryName: null,
            tvaId: null,
            tvaAmount: null,
            createdAt: null,
            updatedAt: null,
            suppliers: [],
          },
        ],
        total: 1,
      });

      useProductStore.getState().removeArticle(9);

      expect(useProductStore.getState().articles).toHaveLength(0);
      expect(useProductStore.getState().total).toBe(0);
    });
  });
});
