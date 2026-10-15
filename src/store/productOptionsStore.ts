import { ProductOption } from "@/models/Product.model";
import { getProductOptions } from "@/services/product.service";
import { create } from "zustand";
import { isAxiosError } from "axios";

interface ProductOptionsState {
  /** Cached product options (id + name). Empty means not loaded yet. */
  productOptions: ProductOption[];
  isLoading: boolean;
  error: string | null;

  /**
   * Loads all product options from the API only when the store is empty;
   * otherwise returns the cached entries without any network call.
   */
  loadProductOptions: () => Promise<void>;
  /**
   * Inserts a newly created product into the cached options so it becomes
   * immediately selectable, without waiting for a full refetch.
   */
  addProductOption: (option: ProductOption) => void;
  /** Replaces an existing option, used when a product is renamed. */
  updateProductOption: (option: ProductOption) => void;
  /** Drops an option from the cache, used when a product is deleted. */
  removeProductOption: (id: number) => void;
  reset: () => void;
}

const initialState = {
  productOptions: [],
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

export const useProductOptionsStore = create<ProductOptionsState>()(
  (set, get) => ({
    ...initialState,

    loadProductOptions: async () => {
      if (get().productOptions.length > 0) return;
      if (get().isLoading) return;

      set({ isLoading: true, error: null });

      try {
        const response = await getProductOptions();
        set({ productOptions: response.data, isLoading: false });
      } catch (err: unknown) {
        const message = extractErrorMessage(
          err,
          "Erreur lors du chargement des produits",
        );
        set({ error: message, isLoading: false });
      }
    },

    addProductOption: (option) =>
      set((prev) => {
        // Ignore duplicates: the API already returned it on a concurrent load.
        if (prev.productOptions.some((o) => o.id === option.id)) {
          return prev;
        }
        return {
          productOptions: [...prev.productOptions, option].sort((a, b) =>
            a.name.localeCompare(b.name),
          ),
        };
      }),

    updateProductOption: (option) =>
      set((prev) => ({
        productOptions: prev.productOptions
          .map((o) => (o.id === option.id ? option : o))
          .sort((a, b) => a.name.localeCompare(b.name)),
      })),

    removeProductOption: (id) =>
      set((prev) => ({
        productOptions: prev.productOptions.filter((o) => o.id !== id),
      })),

    reset: () => set(initialState),
  }),
);
