import { SupplierModel, SupplierFilters } from "@/models/Supplier.model";
import { ListSupplierRequest } from "@/models/Supplier.model";
import { getFilteredSuppliers } from "@/services/supplier.service";
import { create } from "zustand";
import { isAxiosError } from "axios";
import { createPageCache } from "@/store/pageCache";

interface SupplierState {
  // Data
  suppliers: SupplierModel[];
  total: number;
  page: number;
  pageSize: number;
  lastPage: boolean;

  // Search & filters
  searchQuery: string;
  contactFilter: string;
  isFiltered: boolean;

  // UI state
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchSuppliers: (reset?: boolean) => Promise<void>;
  goToPage: (targetPage: number, force?: boolean, throwOnError?: boolean) => Promise<void>;
  loadNextPage: () => Promise<void>;
  loadPreviousPage: () => Promise<void>;
  refreshSuppliers: () => Promise<void>;
  setSearchQuery: (query: string) => void;
  searchSuppliers: () => Promise<void>;
  clearSearch: () => Promise<void>;
  setContactFilter: (contact: string) => void;
  applyFilters: () => Promise<void>;
  clearFilters: () => Promise<void>;
  addSupplier: (supplier: SupplierModel) => void;
  updateSupplier: (id: number, data: Partial<SupplierModel>) => void;
  removeSupplier: (id: number) => void;
  reset: () => void;
  clearError: () => void;
}

const initialState = {
  suppliers: [],
  total: 0,
  page: 1,
  pageSize: 20,
  lastPage: false,
  searchQuery: "",
  contactFilter: "",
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
    // API responded with an error status — use its message field
    if (err.response?.data?.message) {
      return err.response.data.message;
    }
    // Network error (no response received, e.g. server is unreachable)
    if (!err.response) {
      return "Une erreur est survenue lors de la connexion au serveur. Veuillez rafraîchir la page et réessayer.";
    }
  }
  // Fallback: standard Error instance or generic message
  return err instanceof Error ? err.message : defaultMessage;
}

/**
 * Builds the filters object from the current search query and contact filter.
 * Returns undefined if no filters are active.
 */
function buildFilters(
  searchQuery: string,
  contactFilter: string,
): SupplierFilters | undefined {
  const filters: SupplierFilters = {};
  if (searchQuery.trim()) filters.name = searchQuery.trim();
  if (contactFilter.trim()) filters.contact = contactFilter.trim();
  return Object.keys(filters).length > 0 ? filters : undefined;
}

/** Page cache scoped to the suppliers listing page (cleared on leave). */
const pageCache = createPageCache<SupplierModel>();

export const useSupplierStore = create<SupplierState>()((set, get) => ({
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
          suppliers: cached.items,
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

    const params: ListSupplierRequest = {
      page: targetPage,
      pageSize: state.pageSize,
      filters: buildFilters(state.searchQuery, state.contactFilter),
    };

    try {
      const response = await getFilteredSuppliers(params);
      if (!pageCache.isCurrent(token)) return;
      const { items, total, page, pageSize, lastPage } = response.data;

      const snapshot = { items, total, page, pageSize, lastPage };
      pageCache.set(targetPage, snapshot);

      set({
        suppliers: snapshot.items,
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
        "Erreur lors du chargement des fournisseurs",
      );
      set({ error: message, isLoading: false });
      if (throwOnError) throw err;
    }
  },

  fetchSuppliers: async (reset = false) => {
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

  refreshSuppliers: async () => {
    const state = get();
    if (state.isLoading) return;

    await get().goToPage(1, true);
  },

  setSearchQuery: (query: string) => {
    set({ searchQuery: query });
  },

  searchSuppliers: async () => {
    // Reset to first page and fetch with search filter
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
    const hasAdvancedFilters = Boolean(get().contactFilter.trim());

    set({
      searchQuery: "",
      isFiltered: hasAdvancedFilters,
      page: 1,
      error: null,
    });

    await get().goToPage(1, true);
  },

  setContactFilter: (contact: string) => {
    set({ contactFilter: contact });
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
      contactFilter: "",
      isFiltered: false,
      page: 1,
      error: null,
    });

    await get().goToPage(1, true, true);
  },

  addSupplier: (supplier: SupplierModel) => {
    pageCache.clear();
    set((prev) => ({
      suppliers: [supplier, ...prev.suppliers],
      total: prev.total + 1,
    }));
  },

  updateSupplier: (id: number, data: Partial<SupplierModel>) => {
    pageCache.clear();
    set((prev) => ({
      suppliers: prev.suppliers.map((s) =>
        s.id === id ? { ...s, ...data } : s,
      ),
    }));
  },

  removeSupplier: (id: number) => {
    pageCache.clear();
    set((prev) => ({
      suppliers: prev.suppliers.filter((s) => s.id !== id),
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
