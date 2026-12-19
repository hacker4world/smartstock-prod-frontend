import {
  ArticleModel,
  ListProductRequest,
  ProductFilters,
  ProductStats,
  StockTypeFilter,
  productToArticleModel,
} from "@/models/Product.model";
import { productClient } from "@/services/product.service";
import { create } from "zustand";
import { isAxiosError } from "axios";
import { createPageCache } from "@/store/pageCache";

interface ProductState {
  // Data
  articles: ArticleModel[];
  total: number;
  page: number;
  pageSize: number;
  lastPage: boolean;
  stats: ProductStats | null;
  statsLoading: boolean;
  statsError: string | null;

  // Search & filters
  searchQuery: string;
  isFiltered: boolean;

  // Advanced filter state
  currentStockFilter: string;
  minimumStockFilter: string;
  averagePriceFilter: string;
  unitFilter: string;
  unitFilterLabel: string;
  warehouseFilter: string;
  warehouseFilterLabel: string;
  categoryFilter: string;
  categoryFilterLabel: string;
  stockTypeFilter: StockTypeFilter;

  // UI state
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchArticles: (reset?: boolean) => Promise<void>;
  goToPage: (targetPage: number, force?: boolean, throwOnError?: boolean) => Promise<void>;
  loadNextPage: () => Promise<void>;
  loadPreviousPage: () => Promise<void>;
  refreshArticles: () => Promise<void>;
  fetchStats: () => Promise<void>;
  setSearchQuery: (query: string) => void;
  searchArticles: () => Promise<void>;
  clearSearch: () => Promise<void>;
  setCurrentStockFilter: (value: string) => void;
  setMinimumStockFilter: (value: string) => void;
  setAveragePriceFilter: (value: string) => void;
  setUnitFilter: (value: string) => void;
  setWarehouseFilter: (value: string) => void;
  setCategoryFilter: (value: string) => void;
  setFilterLabels: (labels: {
    unitFilterLabel?: string;
    warehouseFilterLabel?: string;
    categoryFilterLabel?: string;
  }) => void;
  setStockTypeFilter: (value: StockTypeFilter) => void;
  applyFilters: () => Promise<void>;
  clearFilters: () => Promise<void>;
  addArticle: (article: ArticleModel) => void;
  updateArticle: (id: number, data: Partial<ArticleModel>) => void;
  removeArticle: (id: number) => void;
  reset: () => void;
  clearError: () => void;
}

const initialState = {
  articles: [],
  total: 0,
  page: 1,
  pageSize: 20,
  lastPage: false,
  stats: null as ProductStats | null,
  statsLoading: false,
  statsError: null,
  searchQuery: "",
  isFiltered: false,
  currentStockFilter: "",
  minimumStockFilter: "",
  averagePriceFilter: "",
  unitFilter: "",
  unitFilterLabel: "",
  warehouseFilter: "",
  warehouseFilterLabel: "",
  categoryFilter: "",
  categoryFilterLabel: "",
  stockTypeFilter: "" as StockTypeFilter,
  isLoading: false,
  error: null,
};

/**
 * Extracts a user-friendly error message from an unknown error.
 * - API errors: uses the `message` field from the API response body.
 * - Network errors (no response): returns a generic helpful message.
 * - Other errors: falls back to `err.message` or a default string.
 */
function extractErrorMessage(err: unknown, defaultMessage: string): string {
  if (isAxiosError(err)) {
    if (err.response?.data?.message) {
      return err.response.data.message;
    }
    if (!err.response) {
      return "Une erreur est survenue lors de la connexion au serveur. Veuillez rafraîchir la page et réessayer.";
    }
  }
  return err instanceof Error ? err.message : defaultMessage;
}

/** Safely normalizes an optional filter string (guards against partial state). */
export function normalizeFilterValue(value: string | undefined | null): string {
  return typeof value === "string" ? value : "";
}

/**
 * Builds the filters object from the current search query and advanced filters.
 * Returns undefined if no filters are active.
 */
function buildFilters(
  searchQuery: string,
  currentStockFilter: string,
  minimumStockFilter: string,
  averagePriceFilter: string,
  unitFilter: string,
  warehouseFilter: string,
  categoryFilter: string,
  stockTypeFilter: StockTypeFilter,
): ProductFilters | undefined {
  const filters: ProductFilters = {};
  const search = normalizeFilterValue(searchQuery).trim();
  const stock = normalizeFilterValue(currentStockFilter).trim();
  const minimumStock = normalizeFilterValue(minimumStockFilter).trim();
  const averagePrice = normalizeFilterValue(averagePriceFilter).trim();
  const unit = normalizeFilterValue(unitFilter).trim();
  const warehouse = normalizeFilterValue(warehouseFilter).trim();
  const category = normalizeFilterValue(categoryFilter).trim();
  if (search) filters.name = search;
  if (stock) filters.stock = Number(stock); // ← changed from currentStock to stock
  if (minimumStock) filters.minimumStock = Number(minimumStock);
  if (averagePrice) filters.averagePrice = Number(averagePrice);
  if (unit) filters.unitId = Number(unit);
  if (warehouse) filters.warehouseId = Number(warehouse);
  if (category) filters.categoryId = Number(category);
  if (stockTypeFilter) filters.stockType = stockTypeFilter;
  return Object.keys(filters).length > 0 ? filters : undefined;
}

/** Page cache scoped to the articles listing page (cleared on leave). */
const pageCache = createPageCache<ArticleModel>();

export const useProductStore = create<ProductState>()((set, get) => ({
  ...initialState,

  goToPage: async (
    targetPage: number,
    force = false,
    throwOnError = false,
  ) => {
    const state = get();
    if (targetPage < 1) return;
    if (!force && state.isLoading) return;

    if (force) {
      pageCache.clear();
    } else {
      const cached = pageCache.get(targetPage);
      if (cached) {
        set({
          articles: cached.items,
          total: cached.total,
          page: cached.page,
          pageSize: cached.pageSize,
          lastPage: cached.lastPage,
          isLoading: false,
          error: null,
        });
        return;
      }
    }

    set({ isLoading: true, error: null });
    const token = pageCache.begin();

    const params: ListProductRequest = {
      page: targetPage,
      pageSize: state.pageSize,
      filters: buildFilters(
        state.searchQuery,
        state.currentStockFilter,
        state.minimumStockFilter,
        state.averagePriceFilter,
        state.unitFilter,
        state.warehouseFilter,
        state.categoryFilter,
        state.stockTypeFilter,
      ),
    };

    try {
      const response = await productClient.getFiltered(params);
      if (!pageCache.isCurrent(token)) return;
      const { items, total, page, pageSize, lastPage } = response.data.data;

      const snapshot = {
        items: items.map(productToArticleModel),
        total,
        page,
        pageSize,
        lastPage,
      };
      pageCache.set(targetPage, snapshot);

      set({
        articles: snapshot.items,
        total,
        page,
        pageSize,
        lastPage,
        isLoading: false,
      });
    } catch (err: unknown) {
      if (!pageCache.isCurrent(token)) return;
      const message = extractErrorMessage(
        err,
        "Erreur lors du chargement des produits",
      );
      set({ error: message, isLoading: false });
      if (throwOnError) throw err;
    }
  },

  fetchArticles: async (reset = false) => {
    const targetPage = reset ? 1 : get().page;
    await get().goToPage(targetPage, reset);
  },

  loadNextPage: async () => {
    const state = get();
    if (state.lastPage || state.isLoading) return;

    await get().goToPage(state.page + 1);
  },

  loadPreviousPage: async () => {
    const state = get();
    if (state.page <= 1 || state.isLoading) return;

    await get().goToPage(state.page - 1);
  },

  refreshArticles: async () => {
    const state = get();
    if (state.isLoading) return;

    await Promise.all([get().goToPage(1, true), get().fetchStats()]);
  },

  fetchStats: async () => {
    set({ statsLoading: true, statsError: null });
    try {
      const response = await productClient.getStats();
      set({ stats: response.data.data });
    } catch (err: unknown) {
      // Keep the last known values, but surface the failure so the UI can
      // offer a retry instead of silently showing stale/zero counters.
      set({
        statsError: extractErrorMessage(
          err,
          "Impossible de charger les statistiques",
        ),
      });
    } finally {
      set({ statsLoading: false });
    }
  },

  setSearchQuery: (query: string) => {
    set({ searchQuery: query });
  },

  searchArticles: async () => {
    pageCache.clear();
    set({
      page: 1,
      isFiltered: true,
      error: null,
    });

    await get().goToPage(1, true);
  },

  clearSearch: async () => {
    pageCache.clear();
    const state = get();
    const hasAdvancedFilters = Boolean(
      normalizeFilterValue(state.currentStockFilter).trim() ||
        normalizeFilterValue(state.minimumStockFilter).trim() ||
        normalizeFilterValue(state.averagePriceFilter).trim() ||
        normalizeFilterValue(state.unitFilter).trim() ||
        normalizeFilterValue(state.warehouseFilter).trim() ||
        normalizeFilterValue(state.categoryFilter).trim() ||
        state.stockTypeFilter,
    );

    set({
      searchQuery: "",
      isFiltered: hasAdvancedFilters,
      page: 1,
      error: null,
    });

    await get().goToPage(1, true);
  },

  // ── Advanced filter setters ──────────────────────────────

  setCurrentStockFilter: (value: string) => {
    set({ currentStockFilter: value });
  },

  setMinimumStockFilter: (value: string) => {
    set({ minimumStockFilter: value });
  },

  setAveragePriceFilter: (value: string) => {
    set({ averagePriceFilter: value });
  },

  setUnitFilter: (value: string) => {
    set({ unitFilter: value });
  },

  setWarehouseFilter: (value: string) => {
    set({ warehouseFilter: value });
  },

  setCategoryFilter: (value: string) => {
    set({ categoryFilter: value });
  },

  setFilterLabels: (labels) => {
    set(labels);
  },

  setStockTypeFilter: (value: StockTypeFilter) => {
    set({ stockTypeFilter: value });
  },

  // ── Apply / Clear filters ────────────────────────────────

  applyFilters: async () => {
    pageCache.clear();
    const state = get();
    const hasActiveFilters = Boolean(
      normalizeFilterValue(state.searchQuery).trim() ||
        normalizeFilterValue(state.currentStockFilter).trim() ||
        normalizeFilterValue(state.minimumStockFilter).trim() ||
        normalizeFilterValue(state.averagePriceFilter).trim() ||
        normalizeFilterValue(state.unitFilter).trim() ||
        normalizeFilterValue(state.warehouseFilter).trim() ||
        normalizeFilterValue(state.categoryFilter).trim() ||
        state.stockTypeFilter,
    );
    set({
      page: 1,
      isFiltered: hasActiveFilters,
      error: null,
    });

    await get().goToPage(1, true, true);
  },

  clearFilters: async () => {
    pageCache.clear();
    set({
      searchQuery: "",
      currentStockFilter: "",
      minimumStockFilter: "",
      averagePriceFilter: "",
      unitFilter: "",
      unitFilterLabel: "",
      warehouseFilter: "",
      warehouseFilterLabel: "",
      categoryFilter: "",
      categoryFilterLabel: "",
      stockTypeFilter: "",
      isFiltered: false,
      page: 1,
      error: null,
    });

    await get().goToPage(1, true, true);
  },

  addArticle: (article: ArticleModel) => {
    pageCache.clear();
    set((prev) => ({
      articles: [article, ...prev.articles],
      total: prev.total + 1,
    }));
  },

  updateArticle: (id: number, data: Partial<ArticleModel>) => {
    pageCache.clear();
    set((prev) => ({
      articles: prev.articles.map((a) => (a.id === id ? { ...a, ...data } : a)),
    }));
  },

  removeArticle: (id: number) => {
    pageCache.clear();
    set((prev) => ({
      articles: prev.articles.filter((a) => a.id !== id),
      total: prev.total - 1,
    }));
  },

  reset: () => {
    pageCache.clear();
    set({ ...initialState });
  },

  clearError: () => {
    set({ error: null });
  },
}));
