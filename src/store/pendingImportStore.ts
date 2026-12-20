import {
  ImportAdvancedFilterKey,
  ImportFilterLabels,
  ImportFilters,
  ImportResponse,
  ImportStats,
  ListImportDto,
} from "@/models/import-export.dtos";
import {
  findFilteredImports,
  getImportStats,
} from "@/services/import-export.service";
import { create } from "zustand";
import { isAxiosError } from "axios";
import { createPageCache } from "@/store/pageCache";

interface PendingImportState {
  // Data
  imports: ImportResponse[];
  total: number;
  page: number;
  pageSize: number;
  lastPage: boolean;

  // Search & filters
  searchQuery: string;
  filters: ImportFilters | null;
  filterLabels: ImportFilterLabels;
  isFiltered: boolean;

  // Dashboard stats
  stats: ImportStats | null;
  statsLoading: boolean;
  statsError: string | null;

  // UI state
  isLoading: boolean;
  error: string | null;

  // Actions
  goToPage: (
    targetPage: number,
    force?: boolean,
    throwOnError?: boolean,
  ) => Promise<void>;
  fetchImports: (reset?: boolean) => Promise<void>;
  refreshImports: () => Promise<void>;
  fetchStats: () => Promise<void>;
  loadNextPage: () => Promise<void>;
  loadPreviousPage: () => Promise<void>;
  setSearchQuery: (query: string) => void;
  searchImports: () => Promise<void>;
  clearSearch: () => Promise<void>;
  removeImport: (id: number) => void;
  reset: () => void;
  clearError: () => void;
  addImport: (importItem: ImportResponse) => void;

  // Advanced filters
  applyFilters: (
    filters: ImportFilters,
    labels?: ImportFilterLabels,
  ) => Promise<void>;
  removeFilter: (key: ImportAdvancedFilterKey) => Promise<void>;
  clearFilters: () => Promise<void>;
}

const initialState = {
  imports: [] as ImportResponse[],
  total: 0,
  page: 1,
  pageSize: 20,
  lastPage: false,
  searchQuery: "",
  filters: null as ImportFilters | null,
  filterLabels: {} as ImportFilterLabels,
  isFiltered: false,
  stats: null as ImportStats | null,
  statsLoading: false,
  statsError: null as string | null,
  isLoading: false,
  error: null as string | null,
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
 * the currently applied advanced filters. Always includes confirmed: false
 * for pending imports.
 */
function buildFilters(
  searchQuery: string,
  advancedFilters: ImportFilters | null,
): ImportFilters {
  const filters: ImportFilters = {
    confirmed: false,
  };

  // Search query → observation filter
  if (searchQuery.trim()) {
    filters.observation = searchQuery.trim();
  }

  // Merge advanced filters if present
  if (advancedFilters) {
    if (advancedFilters.supplierId !== undefined)
      filters.supplierId = advancedFilters.supplierId;
    if (advancedFilters.manufacturerId !== undefined)
      filters.manufacturerId = advancedFilters.manufacturerId;
    if (advancedFilters.dateFrom !== undefined)
      filters.dateFrom = advancedFilters.dateFrom;
    if (advancedFilters.dateTo !== undefined)
      filters.dateTo = advancedFilters.dateTo;
    if (advancedFilters.productId !== undefined)
      filters.productId = advancedFilters.productId;
    if (advancedFilters.warehouseId !== undefined)
      filters.warehouseId = advancedFilters.warehouseId;
    if (advancedFilters.unitPriceFrom !== undefined)
      filters.unitPriceFrom = advancedFilters.unitPriceFrom;
    if (advancedFilters.unitPriceTo !== undefined)
      filters.unitPriceTo = advancedFilters.unitPriceTo;
    if (advancedFilters.enteredStockFrom !== undefined)
      filters.enteredStockFrom = advancedFilters.enteredStockFrom;
    if (advancedFilters.enteredStockTo !== undefined)
      filters.enteredStockTo = advancedFilters.enteredStockTo;
    if (advancedFilters.accountId !== undefined)
      filters.accountId = advancedFilters.accountId;
  }

  return filters;
}

/** Page cache scoped to the pending imports listing page (cleared on leave). */
const pageCache = createPageCache<ImportResponse>();

export const usePendingImportStore = create<PendingImportState>()((set, get) => ({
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
          imports: cached.items,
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

    const params: ListImportDto = {
      page: targetPage,
      pageSize: state.pageSize,
      filters: buildFilters(state.searchQuery, state.filters),
    };

    try {
      const response = await findFilteredImports(params);
      if (!pageCache.isCurrent(token)) return;
      const { items, total, page, pageSize, lastPage } = response.data;

      const snapshot = { items, total, page, pageSize, lastPage };
      pageCache.set(targetPage, snapshot);

      set({
        imports: snapshot.items,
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
        "Erreur lors du chargement des entrées en attente",
      );
      set({ error: message, isLoading: false });
      if (throwOnError) throw err;
    }
  },

  fetchImports: async (reset = false) => {
    const targetPage = reset ? 1 : get().page;
    await get().goToPage(targetPage, reset);
  },

  refreshImports: async () => {
    if (get().isLoading) return;
    await Promise.all([get().goToPage(1, true), get().fetchStats()]);
  },

  fetchStats: async () => {
    set({ statsLoading: true, statsError: null });
    try {
      const response = await getImportStats(false);
      set({ stats: response.data });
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

  searchImports: async () => {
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

  removeImport: (id: number) => {
    pageCache.clear();
    set((prev) => ({
      imports: prev.imports.filter((imp) => imp.id !== id),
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

  addImport: (importItem: ImportResponse) => {
    pageCache.clear();
    set((prev) => ({
      imports: [importItem, ...prev.imports],
      total: prev.total + 1,
    }));
  },

  // ── Advanced filters ─────────────────────────

  applyFilters: async (filters: ImportFilters, labels = {}) => {
    set({
      filters,
      filterLabels: labels,
      page: 1,
      isFiltered: true,
      error: null,
    });

    await get().goToPage(1, true, true);
  },

  removeFilter: async (key: ImportAdvancedFilterKey) => {
    const state = get();
    if (!state.filters) return;

    const nextFilters: ImportFilters = { ...state.filters };
    delete nextFilters[key];

    const nextLabels: ImportFilterLabels = { ...state.filterLabels };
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
