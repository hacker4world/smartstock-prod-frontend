import { SupplierOption } from "@/models/Supplier.model";
import { getSupplierOptions } from "@/services/supplier.service";
import { create } from "zustand";
import { isAxiosError } from "axios";

interface SupplierOptionsState {
  /** Cached supplier options (id + name). Empty means not loaded yet. */
  supplierOptions: SupplierOption[];
  isLoading: boolean;
  error: string | null;

  /**
   * Loads all supplier options from the API only when the store is empty;
   * otherwise returns the cached entries without any network call.
   */
  loadSupplierOptions: () => Promise<void>;
  /**
   * Inserts a newly created supplier into the cached options so it becomes
   * immediately selectable, without waiting for a full refetch.
   */
  addSupplierOption: (option: SupplierOption) => void;
  /** Replaces an existing option, used when a supplier is renamed. */
  updateSupplierOption: (option: SupplierOption) => void;
  /** Drops an option from the cache, used when a supplier is deleted. */
  removeSupplierOption: (id: number) => void;
  reset: () => void;
}

const initialState = {
  supplierOptions: [],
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

export const useSupplierOptionsStore = create<SupplierOptionsState>()(
  (set, get) => ({
    ...initialState,

    loadSupplierOptions: async () => {
      if (get().supplierOptions.length > 0) return;
      if (get().isLoading) return;

      set({ isLoading: true, error: null });

      try {
        const response = await getSupplierOptions();
        set({ supplierOptions: response.data, isLoading: false });
      } catch (err: unknown) {
        const message = extractErrorMessage(
          err,
          "Erreur lors du chargement des fournisseurs",
        );
        set({ error: message, isLoading: false });
      }
    },

    addSupplierOption: (option) =>
      set((prev) => {
        // Ignore duplicates: the API already returned it on a concurrent load.
        if (prev.supplierOptions.some((o) => o.id === option.id)) {
          return prev;
        }
        return {
          supplierOptions: [...prev.supplierOptions, option].sort((a, b) =>
            a.name.localeCompare(b.name),
          ),
        };
      }),

    updateSupplierOption: (option) =>
      set((prev) => ({
        supplierOptions: prev.supplierOptions
          .map((o) => (o.id === option.id ? option : o))
          .sort((a, b) => a.name.localeCompare(b.name)),
      })),

    removeSupplierOption: (id) =>
      set((prev) => ({
        supplierOptions: prev.supplierOptions.filter((o) => o.id !== id),
      })),

    reset: () => set(initialState),
  }),
);
