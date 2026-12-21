import { create } from "zustand";
import {
  ListPurchaseRequestDto,
  PurchaseRequestAdvancedFilterKey,
  PurchaseRequestEntity,
  PurchaseRequestFilterLabels,
  PurchaseRequestFilters,
} from "@/models/purchaseRequest.model";
import { findFilteredPurchaseRequests } from "@/services/purchaseRequest.service";
import { isAxiosError } from "axios";
import { createPageCache } from "@/store/pageCache";

interface PurchaseRequestState {
  requests: PurchaseRequestEntity[];
  total: number;
  page: number;
  pageSize: number;
  lastPage: boolean;
  searchQuery: string;
  filters: PurchaseRequestFilters | null;
  filterLabels: PurchaseRequestFilterLabels;
  isFiltered: boolean;
  isLoading: boolean;
  error: string | null;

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
  addRequest: (request: PurchaseRequestEntity) => void;
  reset: () => void;
  clearError: () => void;
  applyFilters: (
    filters: PurchaseRequestFilters,
    labels?: PurchaseRequestFilterLabels,
  ) => Promise<void>;
  removeFilter: (key: PurchaseRequestAdvancedFilterKey) => Promise<void>;
  clearFilters: () => Promise<void>;
}

const initialState = {
  requests: [] as PurchaseRequestEntity[],
  total: 0,
  page: 1,
  pageSize: 20,
  lastPage: false,
  searchQuery: "",
  filters: null as PurchaseRequestFilters | null,
  filterLabels: {} as PurchaseRequestFilterLabels,
  isFiltered: false,
  isLoading: false,
  error: null as string | null,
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
  confirmed: boolean,
  searchQuery: string,
  advancedFilters: PurchaseRequestFilters | null,
): PurchaseRequestFilters {
  const filters: PurchaseRequestFilters = { confirmed };
  if (searchQuery.trim()) {
    filters.observation = searchQuery.trim();
  }
  if (advancedFilters) {
    if (advancedFilters.dateFrom !== undefined)
      filters.dateFrom = advancedFilters.dateFrom;
    if (advancedFilters.dateTo !== undefined)
      filters.dateTo = advancedFilters.dateTo;
    if (advancedFilters.productId !== undefined)
      filters.productId = advancedFilters.productId;
  }
  return filters;
}

function createPurchaseRequestStore(confirmed: boolean) {
  const pageCache = createPageCache<PurchaseRequestEntity>();

  return create<PurchaseRequestState>()((set, get) => ({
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

      const params: ListPurchaseRequestDto = {
        page: targetPage,
        pageSize: state.pageSize,
        filters: buildFilters(confirmed, state.searchQuery, state.filters),
      };

      try {
        const response = await findFilteredPurchaseRequests(params);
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
          confirmed
            ? "Erreur lors du chargement des demandes d’achat confirmées"
            : "Erreur lors du chargement des demandes d’achat",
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
        total: Math.max(0, prev.total - 1),
      }));
    },

    addRequest: (requestItem: PurchaseRequestEntity) => {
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

    applyFilters: async (filters: PurchaseRequestFilters, labels = {}) => {
      set({
        filters,
        filterLabels: labels,
        page: 1,
        isFiltered: true,
        error: null,
      });
      await get().goToPage(1, true, true);
    },

    removeFilter: async (key: PurchaseRequestAdvancedFilterKey) => {
      const state = get();
      if (!state.filters) return;

      const nextFilters: PurchaseRequestFilters = { ...state.filters };
      delete nextFilters[key];

      const nextLabels: PurchaseRequestFilterLabels = {
        ...state.filterLabels,
      };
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
  }));
}

export const usePendingPurchaseRequestStore =
  createPurchaseRequestStore(false);
export const useConfirmedPurchaseRequestStore =
  createPurchaseRequestStore(true);
