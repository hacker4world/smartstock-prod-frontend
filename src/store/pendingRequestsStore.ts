// src/store/pendingRequestsStore.ts
import { create } from "zustand";
import {
  ProductRequestEntity,
  ProductRequestFilters,
  ListProductRequestDto,
  RequestAdvancedFilterKey,
  RequestFilterLabels,
} from "@/models/request.model";
import { findFilteredRequests } from "@/services/request.service";
import { isAxiosError } from "axios";
import { createPageCache } from "@/store/pageCache";

interface PendingRequestState {
  // … existing state …
  requests: ProductRequestEntity[];
  total: number;
  page: number;
  pageSize: number;
  lastPage: boolean;
  searchQuery: string;
  filters: ProductRequestFilters | null;
  filterLabels: RequestFilterLabels;
  isFiltered: boolean;
  isLoading: boolean;
  error: string | null;

  // … existing actions …
  goToPage: (
    targetPage: number,
    force?: boolean,
    throwOnError?: boolean,
  ) => Promise<void>;
  fetchRequests: (reset?: boolean) => Promise<void>;
  loadNextPage: () => Promise<void>;
  loadPreviousPage: () => Promise<void>;
  setSearchQuery: (query: string) => void;
  searchRequests: () => Promise<void>;
  clearSearch: () => Promise<void>;
  removeRequest: (id: number) => void;
  addRequest: (request: ProductRequestEntity) => void;
  reset: () => void;
  clearError: () => void;

  // NEW ── Advanced filters
  applyFilters: (
    filters: ProductRequestFilters,
    labels?: RequestFilterLabels,
  ) => Promise<void>;
  removeFilter: (key: RequestAdvancedFilterKey) => Promise<void>;
  clearFilters: () => Promise<void>;
}

const initialState = {
  requests: [],
  total: 0,
  page: 1,
  pageSize: 20,
  lastPage: false,
  searchQuery: "",
  filters: null as ProductRequestFilters | null,
  filterLabels: {} as RequestFilterLabels,
  isFiltered: false,
  isLoading: false,
  error: null,
};

function extractErrorMessage(err: unknown, defaultMessage: string): string {
  if (isAxiosError(err)) {
    if (err.response?.data?.message) return err.response.data.message;
    if (!err.response)
      return "Une erreur est survenue lors de la connexion au serveur.";
  }
  return err instanceof Error ? err.message : defaultMessage;
}

function buildFilters(
  searchQuery: string,
  advancedFilters: ProductRequestFilters | null,
): ProductRequestFilters {
  const filters: ProductRequestFilters = {
    confirmed: false, // always pending only
  };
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

/** Page cache scoped to the pending requests listing page (cleared on leave). */
const pageCache = createPageCache<ProductRequestEntity>();

export const usePendingRequestStore = create<PendingRequestState>()(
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
            requests: cached.items,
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

      const params: ListProductRequestDto = {
        page: targetPage,
        pageSize: state.pageSize,
        filters: buildFilters(state.searchQuery, state.filters),
      };

      try {
        const response = await findFilteredRequests(params);
        if (!pageCache.isCurrent(token)) return;
        const { items, total, page, pageSize, lastPage } = response.data;

        const snapshot = { items, total, page, pageSize, lastPage };
        pageCache.set(targetPage, snapshot);

        set({
          requests: snapshot.items,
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
          "Erreur lors du chargement des demandes",
        );
        set({ error: message, isLoading: false });
        if (throwOnError) throw err;
      }
    },

    fetchRequests: async (reset = false) => {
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

    setSearchQuery: (query: string) => set({ searchQuery: query }),

    searchRequests: async () => {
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

    removeRequest: (id: number) => {
      pageCache.clear();
      set((prev) => ({
        requests: prev.requests.filter((req) => req.id !== id),
        total: prev.total - 1,
      }));
    },

    addRequest: (requestItem: ProductRequestEntity) => {
      pageCache.clear();
      set((prev) => ({
        requests: [requestItem, ...prev.requests],
        total: prev.total + 1,
      }));
    },

    reset: () => {
      pageCache.clear();
      set({ ...initialState });
    },

    clearError: () => set({ error: null }),

    // ── NEW Advanced filters ───────────────────────
    applyFilters: async (filters: ProductRequestFilters, labels = {}) => {
      set({
        filters,
        filterLabels: labels,
        page: 1,
        isFiltered: true,
        error: null,
      });

      await get().goToPage(1, true, true);
    },

    removeFilter: async (key: RequestAdvancedFilterKey) => {
      const state = get();
      if (!state.filters) return;

      const nextFilters: ProductRequestFilters = { ...state.filters };
      delete nextFilters[key];

      const nextLabels: RequestFilterLabels = { ...state.filterLabels };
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
  }),
);
