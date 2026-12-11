import {
  ManufacturerModel,
  ManufacturerFilters,
} from "@/models/Manufacturer.model";
import { ListManufacturerRequest } from "@/models/Manufacturer.model";
import { getFilteredManufacturers } from "@/services/manufacturer.service";
import { create } from "zustand";
import { isAxiosError } from "axios";
import { createPageCache } from "@/store/pageCache";

interface ManufacturerState {
  // Data
  manufacturers: ManufacturerModel[];
  total: number;
  page: number;
  pageSize: number;
  lastPage: boolean;

  // Search & filters
  searchQuery: string;
  contactFilter: string;
  addressFilter: string;
  isFiltered: boolean;

  // UI state
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchManufacturers: (reset?: boolean) => Promise<void>;
  goToPage: (targetPage: number, force?: boolean, throwOnError?: boolean) => Promise<void>;
  loadNextPage: () => Promise<void>;
  loadPreviousPage: () => Promise<void>;
  refreshManufacturers: () => Promise<void>;
  setSearchQuery: (query: string) => void;
  searchManufacturers: () => Promise<void>;
  clearSearch: () => Promise<void>;
  setContactFilter: (contact: string) => void;
  setAddressFilter: (address: string) => void;
  applyFilters: () => Promise<void>;
  clearFilters: () => Promise<void>;
  addManufacturer: (manufacturer: ManufacturerModel) => void;
  updateManufacturer: (id: number, data: Partial<ManufacturerModel>) => void;
  removeManufacturer: (id: number) => void;
  reset: () => void;
  clearError: () => void;
}

const initialState = {
  manufacturers: [],
  total: 0,
  page: 1,
  pageSize: 20,
  lastPage: false,
  searchQuery: "",
  contactFilter: "",
  addressFilter: "",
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
 * Builds the filters object from the current search query, contact filter,
 * and address filter.
 * Returns undefined if no filters are active.
 */
function buildFilters(
  searchQuery: string,
  contactFilter: string,
  addressFilter: string,
): ManufacturerFilters | undefined {
  const filters: ManufacturerFilters = {};
  if (searchQuery.trim()) filters.name = searchQuery.trim();
  if (contactFilter.trim()) filters.contact = contactFilter.trim();
  if (addressFilter.trim()) filters.address = addressFilter.trim();
  return Object.keys(filters).length > 0 ? filters : undefined;
}

/** Page cache scoped to the manufacturers listing page (cleared on leave). */
const pageCache = createPageCache<ManufacturerModel>();

export const useManufacturerStore = create<ManufacturerState>()((set, get) => ({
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
          manufacturers: cached.items,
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

    const params: ListManufacturerRequest = {
      page: targetPage,
      pageSize: state.pageSize,
      filters: buildFilters(
        state.searchQuery,
        state.contactFilter,
        state.addressFilter,
      ),
    };

    try {
      const response = await getFilteredManufacturers(params);
      if (!pageCache.isCurrent(token)) return;
      const { items, total, page, pageSize, lastPage } = response.data;

      const snapshot = { items, total, page, pageSize, lastPage };
      pageCache.set(targetPage, snapshot);

      set({
        manufacturers: snapshot.items,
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
        "Erreur lors du chargement des fabricants",
      );
      set({ error: message, isLoading: false });
      if (throwOnError) throw err;
    }
  },

  fetchManufacturers: async (reset = false) => {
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

  refreshManufacturers: async () => {
    const state = get();
    if (state.isLoading) return;

    await get().goToPage(1, true);
  },

  setSearchQuery: (query: string) => {
    set({ searchQuery: query });
  },

  searchManufacturers: async () => {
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
    const state = get();
    const hasAdvancedFilters = Boolean(
      state.contactFilter.trim() || state.addressFilter.trim(),
    );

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

  setAddressFilter: (address: string) => {
    set({ addressFilter: address });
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
      addressFilter: "",
      isFiltered: false,
      page: 1,
      error: null,
    });

    await get().goToPage(1, true, true);
  },

  addManufacturer: (manufacturer: ManufacturerModel) => {
    pageCache.clear();
    set((prev) => ({
      manufacturers: [manufacturer, ...prev.manufacturers],
      total: prev.total + 1,
    }));
  },

  updateManufacturer: (id: number, data: Partial<ManufacturerModel>) => {
    pageCache.clear();
    set((prev) => ({
      manufacturers: prev.manufacturers.map((m) =>
        m.id === id ? { ...m, ...data } : m,
      ),
    }));
  },

  removeManufacturer: (id: number) => {
    pageCache.clear();
    set((prev) => ({
      manufacturers: prev.manufacturers.filter((m) => m.id !== id),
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
