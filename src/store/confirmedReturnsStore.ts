// src/store/confirmedReturnsStore.ts
import { create } from "zustand";
import {
  ReturnAdvancedFilterKey,
  ReturnEntity,
  ReturnFilterLabels,
  ReturnFilters,
  ListReturnDto,
} from "@/models/return.model";
import { findFilteredReturns } from "@/services/return.service";
import { isAxiosError } from "axios";
import { createPageCache } from "@/store/pageCache";

interface ConfirmedReturnState {
  returns: ReturnEntity[];
  total: number;
  page: number;
  pageSize: number;
  lastPage: boolean;
  searchQuery: string;
  filters: ReturnFilters | null;
  filterLabels: ReturnFilterLabels;
  isFiltered: boolean;
  isLoading: boolean;
  error: string | null;

  goToPage: (
    targetPage: number,
    force?: boolean,
    throwOnError?: boolean,
  ) => Promise<void>;
  fetchReturns: (reset?: boolean) => Promise<void>;
  loadNextPage: () => Promise<void>;
  loadPreviousPage: () => Promise<void>;
  setSearchQuery: (query: string) => void;
  searchReturns: () => Promise<void>;
  clearSearch: () => Promise<void>;
  applyFilters: (
    filters: ReturnFilters,
    labels?: ReturnFilterLabels,
  ) => Promise<void>;
  removeFilter: (key: ReturnAdvancedFilterKey) => Promise<void>;
  clearFilters: () => Promise<void>;
  reset: () => void;
  clearError: () => void;
}

const initialState = {
  returns: [],
  total: 0,
  page: 1,
  pageSize: 20,
  lastPage: false,
  searchQuery: "",
  filters: null,
  filterLabels: {} as ReturnFilterLabels,
  isFiltered: false,
  isLoading: false,
  error: null,
};

function extractErrorMessage(err: unknown, defaultMessage: string): string {
  if (isAxiosError(err)) {
    if (err.response?.data?.message) return err.response.data.message;
    if (!err.response) return "Erreur réseau.";
  }
  return err instanceof Error ? err.message : defaultMessage;
}

function buildFilters(
  searchQuery: string,
  advancedFilters: ReturnFilters | null,
): ReturnFilters {
  const filters: ReturnFilters = { confirmed: true }; // ← only confirmed
  if (searchQuery.trim()) {
    filters.observation = searchQuery.trim();
  }
  if (advancedFilters) {
    if (advancedFilters.constructionSiteId !== undefined)
      filters.constructionSiteId = advancedFilters.constructionSiteId;
    if (advancedFilters.dateFrom !== undefined)
      filters.dateFrom = advancedFilters.dateFrom;
    if (advancedFilters.dateTo !== undefined)
      filters.dateTo = advancedFilters.dateTo;
    if (advancedFilters.productId !== undefined)
      filters.productId = advancedFilters.productId;
    if (advancedFilters.accountId !== undefined)
      filters.accountId = advancedFilters.accountId;
  }
  return filters;
}

/** Page cache scoped to the confirmed returns listing page (cleared on leave). */
const pageCache = createPageCache<ReturnEntity>();

export const useConfirmedReturnStore = create<ConfirmedReturnState>()(
  (set, get) => ({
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
            returns: cached.items,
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

      const params: ListReturnDto = {
        page: targetPage,
        pageSize: state.pageSize,
        filters: buildFilters(state.searchQuery, state.filters),
      };

      try {
        const response = await findFilteredReturns(params);
        if (!pageCache.isCurrent(token)) return;
        const { items, total, page, pageSize } = response.data;

        const snapshot = {
          items,
          total,
          page,
          pageSize,
          lastPage: items.length < state.pageSize,
        };
        pageCache.set(targetPage, snapshot);

        set({
          returns: snapshot.items,
          total,
          page,
          pageSize,
          lastPage: snapshot.lastPage,
          isLoading: false,
        });
      } catch (err) {
        if (!pageCache.isCurrent(token)) return;
        set({
          error: extractErrorMessage(err, "Erreur de chargement"),
          isLoading: false,
        });
        if (throwOnError) throw err;
      }
    },

    fetchReturns: async (reset = false) => {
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

    setSearchQuery: (query) => set({ searchQuery: query }),

    searchReturns: async () => {
      set({
        page: 1,
        isFiltered: true,
        error: null,
      });

      await get().goToPage(1, true);
    },

    clearSearch: async () => {
      set({
        searchQuery: "",
        isFiltered: get().filters !== null,
        page: 1,
        error: null,
      });

      await get().goToPage(1, true);
    },

    applyFilters: async (filters, labels = {}) => {
      set({
        filters,
        filterLabels: labels,
        page: 1,
        isFiltered: true,
        error: null,
      });

      await get().goToPage(1, true, true);
    },

    removeFilter: async (key: ReturnAdvancedFilterKey) => {
      const state = get();
      if (!state.filters) return;

      const nextFilters: ReturnFilters = { ...state.filters };
      delete nextFilters[key];

      const nextLabels: ReturnFilterLabels = { ...state.filterLabels };
      delete nextLabels[key];

      const hasAdvancedFilters = Object.values(nextFilters).some(
        (value) => value !== undefined && value !== null && value !== "",
      );

      set({
        filters: hasAdvancedFilters ? nextFilters : null,
        filterLabels: hasAdvancedFilters ? nextLabels : {},
        page: 1,
        isFiltered: Boolean(state.searchQuery.trim()) || hasAdvancedFilters,
        error: null,
      });

      await get().goToPage(1, true, true);
    },

    clearFilters: async () => {
      set({
        filters: null,
        filterLabels: {},
        searchQuery: "",
        isFiltered: false,
        page: 1,
        error: null,
      });

      await get().goToPage(1, true, true);
    },

    reset: () => {
      pageCache.clear();
      set({ ...initialState });
    },

    clearError: () => set({ error: null }),
  }),
);
