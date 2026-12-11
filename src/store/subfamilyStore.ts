import {
  SubfamilyModel,
  SubfamilyFilters,
  ListSubfamilyRequest,
  mapToSubfamilyModel,
} from "@/models/Subfamily.model";
import { getFilteredSubfamilies } from "@/services/subfamily.service";
import { create } from "zustand";
import { isAxiosError } from "axios";
import { createPageCache } from "@/store/pageCache";

interface SubfamilyState {
  // Data
  subfamilies: SubfamilyModel[];
  total: number;
  page: number;
  pageSize: number;
  lastPage: boolean;

  // Search & filters
  searchQuery: string;
  familyFilter: string;
  isFiltered: boolean;

  // UI state
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchSubfamilies: (reset?: boolean) => Promise<void>;
  goToPage: (targetPage: number, force?: boolean, throwOnError?: boolean) => Promise<void>;
  loadNextPage: () => Promise<void>;
  loadPreviousPage: () => Promise<void>;
  refreshSubfamilies: () => Promise<void>;
  setSearchQuery: (query: string) => void;
  searchSubfamilies: () => Promise<void>;
  clearSearch: () => Promise<void>;
  setFamilyFilter: (familyId: string) => void;
  applyFilters: () => Promise<void>;
  clearFilters: () => Promise<void>;
  addSubfamily: (subfamily: SubfamilyModel) => void;
  updateSubfamily: (id: number, data: Partial<SubfamilyModel>) => void;
  removeSubfamily: (id: number) => void;
  reset: () => void;
  clearError: () => void;
}

const initialState = {
  subfamilies: [],
  total: 0,
  page: 1,
  pageSize: 20,
  lastPage: false,
  searchQuery: "",
  familyFilter: "",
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
  familyFilter: string,
): SubfamilyFilters | undefined {
  const filters: SubfamilyFilters = {};
  if (searchQuery.trim()) filters.name = searchQuery.trim();
  if (familyFilter.trim()) filters.familyId = Number(familyFilter.trim());
  return Object.keys(filters).length > 0 ? filters : undefined;
}

/** Page cache scoped to the subfamilies listing page (cleared on leave). */
const pageCache = createPageCache<SubfamilyModel>();

export const useSubfamilyStore = create<SubfamilyState>()((set, get) => ({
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
          subfamilies: cached.items,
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

    const params: ListSubfamilyRequest = {
      page: targetPage,
      pageSize: state.pageSize,
      filters: buildFilters(state.searchQuery, state.familyFilter),
    };

    try {
      const response = await getFilteredSubfamilies(params);
      if (!pageCache.isCurrent(token)) return;
      const { items, total, page, pageSize, lastPage } = response.data;

      const snapshot = {
        items: items.map(mapToSubfamilyModel),
        total,
        page,
        pageSize,
        lastPage,
      };
      pageCache.set(targetPage, snapshot);

      set({
        subfamilies: snapshot.items,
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
        "Erreur lors du chargement des sous-familles",
      );
      set({ error: message, isLoading: false });
      if (throwOnError) throw err;
    }
  },

  fetchSubfamilies: async (reset = false) => {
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

  refreshSubfamilies: async () => {
    const state = get();
    if (state.isLoading) return;

    await get().goToPage(1, true);
  },

  setSearchQuery: (query: string) => {
    set({ searchQuery: query });
  },

  searchSubfamilies: async () => {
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
    const hasAdvancedFilters = Boolean(get().familyFilter.trim());

    set({
      searchQuery: "",
      isFiltered: hasAdvancedFilters,
      page: 1,
      error: null,
    });

    await get().goToPage(1, true);
  },

  setFamilyFilter: (familyId: string) => {
    set({ familyFilter: familyId });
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
      familyFilter: "",
      isFiltered: false,
      page: 1,
      error: null,
    });

    await get().goToPage(1, true, true);
  },

  addSubfamily: (subfamily: SubfamilyModel) => {
    pageCache.clear();
    set((prev) => ({
      subfamilies: [subfamily, ...prev.subfamilies],
      total: prev.total + 1,
    }));
  },

  updateSubfamily: (id: number, data: Partial<SubfamilyModel>) => {
    pageCache.clear();
    set((prev) => ({
      subfamilies: prev.subfamilies.map((s) =>
        s.id === id ? { ...s, ...data } : s,
      ),
    }));
  },

  removeSubfamily: (id: number) => {
    pageCache.clear();
    set((prev) => ({
      subfamilies: prev.subfamilies.filter((s) => s.id !== id),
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
