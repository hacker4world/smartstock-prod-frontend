import {
  ArticleModel,
  ListProductRequest,
  ProductFilters,
  productToArticleModel,
} from "@/models/Product.model";
import { productClient } from "@/services/product.service";
import { create } from "zustand";
import { isAxiosError } from "axios";

interface ProductState {
  // Data
  articles: ArticleModel[];
  total: number;
  page: number;
  pageSize: number;
  lastPage: boolean;

  // Search & filters
  searchQuery: string;
  isFiltered: boolean;

  // UI state
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchArticles: (reset?: boolean) => Promise<void>;
  loadNextPage: () => Promise<void>;
  setSearchQuery: (query: string) => void;
  searchArticles: () => Promise<void>;
  clearSearch: () => Promise<void>;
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
  searchQuery: "",
  isFiltered: false,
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

/**
 * Builds the filters object from the current search query.
 * Returns undefined if no filters are active.
 */
function buildFilters(searchQuery: string): ProductFilters | undefined {
  const filters: ProductFilters = {};
  if (searchQuery.trim()) filters.name = searchQuery.trim();
  return Object.keys(filters).length > 0 ? filters : undefined;
}

export const useProductStore = create<ProductState>()((set, get) => ({
  ...initialState,

  fetchArticles: async (reset = false) => {
    const state = get();
    const currentPage = reset ? 1 : state.page;

    set({ isLoading: true, error: null });

    if (reset) {
      set({ articles: [], page: 1 });
    }

    const params: ListProductRequest = {
      page: currentPage,
      pageSize: state.pageSize,
      filters: buildFilters(state.searchQuery),
    };

    try {
      const response = await productClient.getFiltered(params);
      const { items, total, page, pageSize, lastPage } = response.data.data;

      set((prev) => ({
        articles: reset
          ? items.map(productToArticleModel)
          : [...prev.articles, ...items.map(productToArticleModel)],
        total,
        page,
        pageSize,
        lastPage,
        isLoading: false,
      }));
    } catch (err: unknown) {
      const message = extractErrorMessage(
        err,
        "Erreur lors du chargement des produits",
      );
      set({ error: message, isLoading: false });
    }
  },

  loadNextPage: async () => {
    const state = get();
    if (state.lastPage || state.isLoading) return;

    set({ page: state.page + 1 });
    await get().fetchArticles(false);
  },

  setSearchQuery: (query: string) => {
    set({ searchQuery: query });
  },

  searchArticles: async () => {
    set({
      articles: [],
      page: 1,
      isFiltered: true,
      error: null,
      isLoading: true,
    });

    const state = get();
    const params: ListProductRequest = {
      page: 1,
      pageSize: state.pageSize,
      filters: buildFilters(state.searchQuery),
    };

    try {
      const response = await productClient.getFiltered(params);
      const { items, total, page, pageSize, lastPage } = response.data.data;

      set({
        articles: items.map(productToArticleModel),
        total,
        page,
        pageSize,
        lastPage,
        isLoading: false,
      });
    } catch (err: unknown) {
      const message = extractErrorMessage(
        err,
        "Erreur lors de la recherche des produits",
      );
      set({ error: message, isLoading: false });
    }
  },

  clearSearch: async () => {
    set({
      searchQuery: "",
      isFiltered: false,
      articles: [],
      page: 1,
      error: null,
      isLoading: true,
    });

    const params: ListProductRequest = {
      page: 1,
      pageSize: get().pageSize,
    };

    try {
      const response = await productClient.getFiltered(params);
      const { items, total, page, pageSize, lastPage } = response.data.data;

      set({
        articles: items.map(productToArticleModel),
        total,
        page,
        pageSize,
        lastPage,
        isLoading: false,
      });
    } catch (err: unknown) {
      const message = extractErrorMessage(
        err,
        "Erreur lors du chargement des produits",
      );
      set({ error: message, isLoading: false });
    }
  },

  addArticle: (article: ArticleModel) => {
    set((prev) => ({
      articles: [article, ...prev.articles],
      total: prev.total + 1,
    }));
  },

  updateArticle: (id: number, data: Partial<ArticleModel>) => {
    set((prev) => ({
      articles: prev.articles.map((a) => (a.id === id ? { ...a, ...data } : a)),
    }));
  },

  removeArticle: (id: number) => {
    set((prev) => ({
      articles: prev.articles.filter((a) => a.id !== id),
      total: prev.total - 1,
    }));
  },

  reset: () => {
    set({ ...initialState });
  },

  clearError: () => {
    set({ error: null });
  },
}));
