import { CategoryOption } from "@/models/Category.model";
import { getCategoryOptions } from "@/services/category.service";
import { create } from "zustand";
import { isAxiosError } from "axios";

interface CategoryOptionsState {
  /** Cached category options (id + name). Empty means not loaded yet. */
  categoryOptions: CategoryOption[];
  isLoading: boolean;
  error: string | null;

  /**
   * Loads all category options from the API only when the store is empty;
   * otherwise returns the cached entries without any network call.
   */
  loadCategoryOptions: () => Promise<void>;
  reset: () => void;
}

const initialState = {
  categoryOptions: [],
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

export const useCategoryOptionsStore = create<CategoryOptionsState>()(
  (set, get) => ({
    ...initialState,

    loadCategoryOptions: async () => {
      if (get().categoryOptions.length > 0) return;

      set({ isLoading: true, error: null });

      try {
        const response = await getCategoryOptions();
        set({ categoryOptions: response.data, isLoading: false });
      } catch (err: unknown) {
        const message = extractErrorMessage(
          err,
          "Erreur lors du chargement des catégories",
        );
        set({ error: message, isLoading: false });
      }
    },

    reset: () => set(initialState),
  }),
);
