import { Account, AccountFilters } from "@/models/Account.model";
import { ListAccountDto } from "@/models/Account.model";
import { listAccounts } from "@/services/account.service";
import { create } from "zustand";
import { isAxiosError } from "axios";
import { createPageCache } from "@/store/pageCache";

interface PendingAccountState {
  // Data
  accounts: Account[];
  total: number;
  page: number;
  pageSize: number;
  lastPage: boolean;

  // Search & filters
  searchQuery: string;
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
  removeAccount: (id: number) => void;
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
 * Builds the filters object. Always includes confirmed: false for pending accounts.
 */
function buildFilters(searchQuery: string): AccountFilters {
  const filters: AccountFilters = {
    confirmed: false,
  };
  if (searchQuery.trim()) {
    filters.lastname = searchQuery.trim();
  }
  return filters;
}

/** Page cache scoped to the pending accounts listing page (cleared on leave). */
const pageCache = createPageCache<Account>();

export const usePendingAccountStore = create<PendingAccountState>()(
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
        filters: buildFilters(state.searchQuery),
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
          "Erreur lors du chargement des comptes en attente",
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
      set({
        searchQuery: "",
        isFiltered: false,
        page: 1,
        error: null,
      });

      await get().goToPage(1, true);
    },

    removeAccount: (id: number) => {
      pageCache.clear();
      set((prev) => ({
        accounts: prev.accounts.filter((a) => a.id !== id),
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
