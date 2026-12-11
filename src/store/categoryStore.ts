import {
  CategoryModel,
  CategoryFilters,
  ListCategoryRequest,
  mapToCategoryModel,
} from "@/models/Category.model";
import { getFilteredCategories } from "@/services/category.service";
import { create } from "zustand";
import { isAxiosError } from "axios";
import { createPageCache } from "@/store/pageCache";

interface CategoryState {
  // Data
  categories: CategoryModel[];
  total: number;
  page: number;
  pageSize: number;
  lastPage: boolean;

  // Search & filters
  searchQuery: string;
  subfamilyFilter: string;
  isFiltered: boolean;

  // UI state
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchCategories: (reset?: boolean) => Promise<void>;
  goToPage: (targetPage: number, force?: boolean, throwOnError?: boolean) => Promise<void>;
  loadNextPage: () => Promise<void>;
  loadPreviousPage: () => Promise<void>;
  refreshCategories: () => Promise<void>;
  setSearchQuery: (query: string) => void;
  searchCategories: () => Promise<void>;
  clearSearch: () => Promise<void>;
  setSubfamilyFilter: (subfamilyId: string) => void;
  applyFilters: () => Promise<void>;
  clearFilters: () => Promise<void>;
  addCategory: (category: CategoryModel) => void;
  updateCategory: (id: number, data: Partial<CategoryModel>) => void;
  removeCategory: (id: number) => void;
  reset: () => void;
  clearError: () => void;
}

const initialState = {
  categories: [],
  total: 0,
  page: 1,
  pageSize: 20,
  lastPage: false,
  searchQuery: "",
  subfamilyFilter: "",
  isFiltered: false,
  isLoading: false,
  error: null,
};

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

function buildFilters(
  searchQuery: string,
  subfamilyFilter: string,
): CategoryFilters | undefined {
  const filters: CategoryFilters = {};
  if (searchQuery.trim()) filters.name = searchQuery.trim();
  if (subfamilyFilter.trim())
    filters.subfamilyId = Number(subfamilyFilter.trim());
  return Object.keys(filters).length > 0 ? filters : undefined;
}

/** Page cache scoped to the categories listing page (cleared on leave). */
const pageCache = createPageCache<CategoryModel>();

export const useCategoryStore = create<CategoryState>()((set, get) => ({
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
          categories: cached.items,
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

    const params: ListCategoryRequest = {
      page: targetPage,
      pageSize: state.pageSize,
      filters: buildFilters(state.searchQuery, state.subfamilyFilter),
    };

    try {
      const response = await getFilteredCategories(params);
      if (!pageCache.isCurrent(token)) return;
      const { items, total, page, pageSize, lastPage } = response.data;

      const snapshot = {
        items: items.map(mapToCategoryModel),
        total,
        page,
        pageSize,
        lastPage,
      };
      pageCache.set(targetPage, snapshot);

      set({
        categories: snapshot.items,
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
        "Erreur lors du chargement des catégories",
      );
      set({ error: message, isLoading: false });
      if (throwOnError) throw err;
    }
  },

  fetchCategories: async (reset = false) => {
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

  refreshCategories: async () => {
    const state = get();
    if (state.isLoading) return;

    await get().goToPage(1, true);
  },

  setSearchQuery: (query: string) => {
    set({ searchQuery: query });
  },

  searchCategories: async () => {
    set({
      page: 1,
      isFiltered: true,
      error: null,
    });

    await get().goToPage(1, true);
  },

  clearSearch: async () => {
    // Clearing the search must not discard the advanced filters: keep them
    // active and only recompute the "filtered" indicator.
    const hasAdvancedFilters = Boolean(get().subfamilyFilter.trim());

    set({
      searchQuery: "",
      isFiltered: hasAdvancedFilters,
      page: 1,
      error: null,
    });

    await get().goToPage(1, true);
  },

  setSubfamilyFilter: (subfamilyId: string) => {
    set({ subfamilyFilter: subfamilyId });
  },

  applyFilters: async () => {
    set({
      page: 1,
      isFiltered: true,
      error: null,
    });

    await get().goToPage(1, true, true);
  },

  clearFilters: async () => {
    // Full reset: drop the search term and every advanced filter.
    set({
      searchQuery: "",
      subfamilyFilter: "",
      isFiltered: false,
      page: 1,
      error: null,
    });

    await get().goToPage(1, true, true);
  },

  addCategory: (category: CategoryModel) => {
    pageCache.clear();
    set((prev) => ({
      categories: [category, ...prev.categories],
      total: prev.total + 1,
    }));
  },

  updateCategory: (id: number, data: Partial<CategoryModel>) => {
    pageCache.clear();
    set((prev) => ({
      categories: prev.categories.map((c) =>
        c.id === id ? { ...c, ...data } : c,
      ),
    }));
  },

  removeCategory: (id: number) => {
    pageCache.clear();
    set((prev) => ({
      categories: prev.categories.filter((c) => c.id !== id),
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
