import {
  ConstructionSiteFilters,
  ConstructionSiteStatus,
  ListConstructionSiteRequest,
  SiteAdvancedFilterKey,
  SiteFilterLabels,
} from "@/models/ConstructionSite.model";
import { SiteModel, mapToSiteModel } from "@/models/Site.model";
import { getFilteredConstructionSites } from "@/services/construction-site.service";
import { create } from "zustand";
import { isAxiosError } from "axios";
import { createPageCache } from "@/store/pageCache";

interface ConstructionSiteState {
  // Data
  sites: SiteModel[];
  total: number;
  page: number;
  pageSize: number;
  lastPage: boolean;

  // Search & filters
  searchQuery: string;
  addressFilter: string;
  managerIdFilter: number | undefined;
  statusFilter: ConstructionSiteStatus | undefined;
  filterLabels: SiteFilterLabels;
  isFiltered: boolean;

  // UI state
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchSites: (reset?: boolean) => Promise<void>;
  goToPage: (targetPage: number, force?: boolean, throwOnError?: boolean) => Promise<void>;
  loadNextPage: () => Promise<void>;
  loadPreviousPage: () => Promise<void>;
  refreshSites: () => Promise<void>;
  setSearchQuery: (query: string) => void;
  searchSites: () => Promise<void>;
  clearSearch: () => Promise<void>;
  setAddressFilter: (address: string) => void;
  setManagerIdFilter: (managerId: number | undefined) => void;
  setStatusFilter: (status: ConstructionSiteStatus | undefined) => void;
  applyFilters: (labels?: SiteFilterLabels) => Promise<void>;
  removeFilter: (key: SiteAdvancedFilterKey) => Promise<void>;
  clearFilters: () => Promise<void>;
  addSite: (site: SiteModel) => void;
  updateSite: (id: number, data: Partial<SiteModel>) => void;
  removeSite: (id: number) => void;
  reset: () => void;
  clearError: () => void;
}

const initialState = {
  sites: [],
  total: 0,
  page: 1,
  pageSize: 20,
  lastPage: false,
  searchQuery: "",
  addressFilter: "",
  managerIdFilter: undefined as number | undefined,
  statusFilter: undefined as ConstructionSiteStatus | undefined,
  filterLabels: {} as SiteFilterLabels,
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
  addressFilter: string,
  managerIdFilter: number | undefined,
  statusFilter: ConstructionSiteStatus | undefined,
): ConstructionSiteFilters | undefined {
  const filters: ConstructionSiteFilters = {};
  if (searchQuery.trim()) filters.name = searchQuery.trim();
  if (addressFilter.trim()) filters.address = addressFilter.trim();
  if (managerIdFilter !== undefined && managerIdFilter !== null) {
    filters.managerId = managerIdFilter;
  }
  if (statusFilter) {
    filters.status = statusFilter;
  }
  return Object.keys(filters).length > 0 ? filters : undefined;
}

/** Page cache scoped to the sites listing page (cleared on leave). */
const pageCache = createPageCache<SiteModel>();

export const useConstructionSiteStore = create<ConstructionSiteState>()(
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
            sites: cached.items,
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

      const params: ListConstructionSiteRequest = {
        page: targetPage,
        pageSize: state.pageSize,
        filters: buildFilters(
          state.searchQuery,
          state.addressFilter,
          state.managerIdFilter,
          state.statusFilter,
        ),
      };

      try {
        const response = await getFilteredConstructionSites(params);
        if (!pageCache.isCurrent(token)) return;
        const { items, total, page, pageSize, lastPage } = response.data;

        const snapshot = {
          items: items.map(mapToSiteModel),
          total,
          page,
          pageSize,
          lastPage:
            typeof lastPage === "boolean" ? lastPage : page * pageSize >= total,
        };
        pageCache.set(targetPage, snapshot);

        set({
          sites: snapshot.items,
          total,
          page,
          pageSize,
          lastPage: snapshot.lastPage,
          isLoading: false,
        });
      } catch (err: unknown) {
        if (!pageCache.isCurrent(token)) return;
        const message = extractErrorMessage(
          err,
          "Erreur lors du chargement des chantiers",
        );
        set({ error: message, isLoading: false });
        if (throwOnError) throw err;
      }
    },

    fetchSites: async (reset = false) => {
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

    refreshSites: async () => {
      const state = get();
      if (state.isLoading) return;

      await get().goToPage(1, true);
    },

    setSearchQuery: (query: string) => {
      set({ searchQuery: query });
    },

    searchSites: async () => {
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
        state.addressFilter.trim() ||
          state.managerIdFilter !== undefined ||
          state.statusFilter !== undefined,
      );

      set({
        searchQuery: "",
        isFiltered: hasAdvancedFilters,
        page: 1,
        error: null,
      });

      await get().goToPage(1, true);
    },

    setAddressFilter: (address: string) => {
      set({ addressFilter: address });
    },

    setManagerIdFilter: (managerId: number | undefined) => {
      set({ managerIdFilter: managerId });
    },

    setStatusFilter: (status: ConstructionSiteStatus | undefined) => {
      set({ statusFilter: status });
    },

    applyFilters: async (labels = {}) => {
      set({
        filterLabels: labels,
        page: 1,
        isFiltered: true,
        error: null,
      });

      await get().goToPage(1, true, true);
    },

    removeFilter: async (key: SiteAdvancedFilterKey) => {
      const state = get();

      const nextLabels: SiteFilterLabels = { ...state.filterLabels };
      delete nextLabels[key];

      const nextAddress = key === "address" ? "" : state.addressFilter;
      const nextManagerId =
        key === "managerId" ? undefined : state.managerIdFilter;
      const nextStatus = key === "status" ? undefined : state.statusFilter;

      const hasAdvancedFilters = Boolean(
        nextAddress.trim() ||
          nextManagerId !== undefined ||
          nextStatus !== undefined,
      );

      set({
        addressFilter: nextAddress,
        managerIdFilter: nextManagerId,
        statusFilter: nextStatus,
        filterLabels: nextLabels,
        page: 1,
        isFiltered: Boolean(state.searchQuery.trim()) || hasAdvancedFilters,
        error: null,
      });

      await get().goToPage(1, true, true);
    },

    clearFilters: async () => {
      // Full reset: drop the search term and every advanced filter.
      set({
        searchQuery: "",
        addressFilter: "",
        managerIdFilter: undefined,
        statusFilter: undefined,
        filterLabels: {},
        isFiltered: false,
        page: 1,
        error: null,
      });

      await get().goToPage(1, true, true);
    },

    addSite: (site: SiteModel) => {
      pageCache.clear();
      set((prev) => ({
        sites: [site, ...prev.sites],
        total: prev.total + 1,
      }));
    },

    updateSite: (id: number, data: Partial<SiteModel>) => {
      pageCache.clear();
      set((prev) => ({
        sites: prev.sites.map((s) => (s.id === id ? { ...s, ...data } : s)),
      }));
    },

    removeSite: (id: number) => {
      pageCache.clear();
      set((prev) => ({
        sites: prev.sites.filter((s) => s.id !== id),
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
  }),
);
