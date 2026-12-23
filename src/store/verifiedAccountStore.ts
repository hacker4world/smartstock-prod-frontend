import {
  Account,
  AccountAdvancedFilterKey,
  AccountFilterLabels,
  AccountFilters,
  ListAccountDto,
} from "@/models/Account.model";
import { listAccounts } from "@/services/account.service";
import { create } from "zustand";
import { isAxiosError } from "axios";
import { createPageCache } from "@/store/pageCache";

interface VerifiedAccountState {
  // Data
  accounts: Account[];
  total: number;
  page: number;
  pageSize: number;
  lastPage: boolean;

  // Search & filters
  searchQuery: string;
  firstnameFilter: string;
  lastnameFilter: string;
  usernameFilter: string;
  roleFilter: number | null;
  filterLabels: AccountFilterLabels;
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
  fetchAccounts: (reset?: boolean) => Promise<void>;
  loadNextPage: () => Promise<void>;
  loadPreviousPage: () => Promise<void>;
  refreshAccounts: () => Promise<void>;
  setSearchQuery: (query: string) => void;
  searchAccounts: () => Promise<void>;
  clearSearch: () => Promise<void>;
  setFirstnameFilter: (value: string) => void;
  setLastnameFilter: (value: string) => void;
  setUsernameFilter: (value: string) => void;
  setRoleFilter: (value: number | null) => void;
  applyFilters: (labels?: AccountFilterLabels) => Promise<void>;
  removeFilter: (key: AccountAdvancedFilterKey) => Promise<void>;
  clearFilters: () => Promise<void>;
  removeAccount: (id: number) => void;
  updateAccount: (id: number, updatedAccount: Account) => void;
  reset: () => void;
  clearError: () => void;
}

const initialState = {
  accounts: [],
  total: 0,
  page: 1,
  pageSize: 20,
  lastPage: false,
  searchQuery: "",
  firstnameFilter: "",
  lastnameFilter: "",
  usernameFilter: "",
  roleFilter: null,
  filterLabels: {} as AccountFilterLabels,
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
 * Builds the filters object. Always includes confirmed: true for verified accounts.
 * Combines the search query with the dedicated filter fields.
 */
function buildFilters(
  searchQuery: string,
  firstnameFilter: string,
  lastnameFilter: string,
  usernameFilter: string,
  roleFilter: number | null,
): AccountFilters {
  const filters: AccountFilters = {
    confirmed: true,
  };
  if (searchQuery.trim()) {
    filters.lastname = searchQuery.trim();
  }
  if (firstnameFilter.trim()) {
    filters.firstname = firstnameFilter.trim();
  }
  if (lastnameFilter.trim()) {
    filters.lastname = lastnameFilter.trim();
  }
  if (usernameFilter.trim()) {
    filters.username = usernameFilter.trim();
  }
  if (roleFilter !== null) {
    filters.roleId = roleFilter;
  }
  return filters;
}

/** Page cache scoped to the verified accounts listing page (cleared on leave). */
const pageCache = createPageCache<Account>();

export const useVerifiedAccountStore = create<VerifiedAccountState>()((set, get) => ({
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
          accounts: cached.items,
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

    const params: ListAccountDto = {
      page: targetPage,
      pageSize: state.pageSize,
      filters: buildFilters(
        state.searchQuery,
        state.firstnameFilter,
        state.lastnameFilter,
        state.usernameFilter,
        state.roleFilter,
      ),
    };

    try {
      const response = await listAccounts(params);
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
        accounts: snapshot.items,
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
        "Erreur lors du chargement des comptes confirmés",
      );
      set({ error: message, isLoading: false });
      if (throwOnError) throw err;
    }
  },

  fetchAccounts: async (reset = false) => {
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

  refreshAccounts: async () => {
    const state = get();
    if (state.isLoading) return;

    await get().fetchAccounts(true);
  },

  setSearchQuery: (query: string) => {
    set({ searchQuery: query });
  },

  searchAccounts: async () => {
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
      state.firstnameFilter.trim() ||
        state.lastnameFilter.trim() ||
        state.usernameFilter.trim() ||
        state.roleFilter !== null,
    );

    set({
      searchQuery: "",
      isFiltered: hasAdvancedFilters,
      page: 1,
      error: null,
    });

    await get().goToPage(1, true);
  },

  setFirstnameFilter: (value: string) => {
    set({ firstnameFilter: value });
  },

  setLastnameFilter: (value: string) => {
    set({ lastnameFilter: value });
  },

  setUsernameFilter: (value: string) => {
    set({ usernameFilter: value });
  },

  setRoleFilter: (value: number | null) => {
    set({ roleFilter: value });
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

  removeFilter: async (key: AccountAdvancedFilterKey) => {
    const state = get();

    const nextLabels: AccountFilterLabels = { ...state.filterLabels };
    delete nextLabels[key];

    const nextFirstname =
      key === "firstname" ? "" : state.firstnameFilter;
    const nextLastname = key === "lastname" ? "" : state.lastnameFilter;
    const nextUsername = key === "username" ? "" : state.usernameFilter;
    const nextRoleId = key === "roleId" ? null : state.roleFilter;

    const hasAdvancedFilters = Boolean(
      nextFirstname.trim() ||
        nextLastname.trim() ||
        nextUsername.trim() ||
        nextRoleId !== null,
    );

    set({
      firstnameFilter: nextFirstname,
      lastnameFilter: nextLastname,
      usernameFilter: nextUsername,
      roleFilter: nextRoleId,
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
      firstnameFilter: "",
      lastnameFilter: "",
      usernameFilter: "",
      roleFilter: null,
      filterLabels: {},
      isFiltered: false,
      page: 1,
      error: null,
    });

    await get().goToPage(1, true, true);
  },

  removeAccount: (id: number) => {
    pageCache.clear();
    set((prev) => ({
      accounts: prev.accounts.filter((a) => a.id !== id),
      total: prev.total - 1,
    }));
  },

  updateAccount: (id: number, updatedAccount: Account) => {
    pageCache.clear();
    set((prev) => ({
      accounts: prev.accounts.map((a) => (a.id === id ? updatedAccount : a)),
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
