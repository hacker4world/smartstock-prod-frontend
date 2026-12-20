import {
  ExportAdvancedFilterKey,
  ExportEntity,
  ExportFilterLabels,
  ExportFilters,
  ListExportDto,
} from "@/models/export.model";
import { findFilteredExports } from "@/services/export.service";
import { create } from "zustand";
import { isAxiosError } from "axios";
import { createPageCache } from "@/store/pageCache";

interface ConfirmedExportState {
  // Data
  exports: ExportEntity[];
  total: number;
  page: number;
  pageSize: number;
  lastPage: boolean;

  // Search & filters
  searchQuery: string;
  filters: ExportFilters | null;
  filterLabels: ExportFilterLabels;
  isFiltered: boolean;

  // UI state
  isLoading: boolean;
  error: string | null;

  // Actions
  goToPage: (
    targetPage: number,
    force?: boolean,
    throwOnError?: boolean,
  ) => Promise<void>;
  fetchExports: (reset?: boolean) => Promise<void>;
  loadNextPage: () => Promise<void>;
  loadPreviousPage: () => Promise<void>;
  setSearchQuery: (query: string) => void;
  searchExports: () => Promise<void>;
  clearSearch: () => Promise<void>;
  removeExport: (id: number) => void;
  reset: () => void;
  clearError: () => void;
  addExport: (exportItem: ExportEntity) => void;

  // Advanced filters
  applyFilters: (
    filters: ExportFilters,
    labels?: ExportFilterLabels,
  ) => Promise<void>;
  removeFilter: (key: ExportAdvancedFilterKey) => Promise<void>;
  clearFilters: () => Promise<void>;
}

const initialState = {
  exports: [] as ExportEntity[],
  total: 0,
  page: 1,
  pageSize: 20,
  lastPage: false,
  searchQuery: "",
  filters: null as ExportFilters | null,
  filterLabels: {} as ExportFilterLabels,
  isFiltered: false,
  isLoading: false,
  error: null,
};

/**
 * Extracts a user-friendly error message from an unknown error.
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
 * Builds the full filters object by merging the search query and
 * the currently applied advanced filters. Always includes confirmed: true
 * for confirmed exports.
 */
function buildFilters(
  searchQuery: string,
  advancedFilters: ExportFilters | null,
): ExportFilters {
  const filters: ExportFilters = {
    confirmed: true,
  };

  if (searchQuery.trim()) {
    filters.observation = searchQuery.trim();
  }

  if (advancedFilters) {
    if (advancedFilters.exportType !== undefined)
      filters.exportType = advancedFilters.exportType;
    if (advancedFilters.warehouseId !== undefined)
      filters.warehouseId = advancedFilters.warehouseId;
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

/** Page cache scoped to the confirmed exports listing page (cleared on leave). */
const pageCache = createPageCache<ExportEntity>();

export const useConfirmedExportStore = create<ConfirmedExportState>()(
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
            exports: cached.items,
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

      const params: ListExportDto = {
        page: targetPage,
        pageSize: state.pageSize,
        filters: buildFilters(state.searchQuery, state.filters),
      };

      try {
        const response = await findFilteredExports(params);
        if (!pageCache.isCurrent(token)) return;
        const { items, total, page, pageSize, lastPage } = response.data;

        const snapshot = { items, total, page, pageSize, lastPage };
        pageCache.set(targetPage, snapshot);

        set({
          exports: snapshot.items,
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
          "Erreur lors du chargement des sorties confirmées",
        );
        set({ error: message, isLoading: false });
        if (throwOnError) throw err;
      }
    },

    fetchExports: async (reset = false) => {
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

    setSearchQuery: (query: string) => {
      set({ searchQuery: query });
    },

    searchExports: async () => {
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

    removeExport: (id: number) => {
      pageCache.clear();
      set((prev) => ({
        exports: prev.exports.filter((exp) => exp.id !== id),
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

    addExport: (exportItem: ExportEntity) => {
      pageCache.clear();
      set((prev) => ({
        exports: [exportItem, ...prev.exports],
        total: prev.total + 1,
      }));
    },

    // ── Advanced filters ─────────────────────────

    applyFilters: async (filters: ExportFilters, labels = {}) => {
      set({
        filters,
        filterLabels: labels,
        page: 1,
        isFiltered: true,
        error: null,
      });

      await get().goToPage(1, true, true);
    },

    removeFilter: async (key: ExportAdvancedFilterKey) => {
      const state = get();
      if (!state.filters) return;

      const nextFilters: ExportFilters = { ...state.filters };
      delete nextFilters[key];

      const nextLabels: ExportFilterLabels = { ...state.filterLabels };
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
