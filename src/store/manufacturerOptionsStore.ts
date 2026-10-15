import { ManufacturerOption } from "@/models/Manufacturer.model";
import { getManufacturerOptions } from "@/services/manufacturer.service";
import { create } from "zustand";
import { isAxiosError } from "axios";

interface ManufacturerOptionsState {
  /** Cached manufacturer options (id + name). Empty means not loaded yet. */
  manufacturerOptions: ManufacturerOption[];
  isLoading: boolean;
  error: string | null;

  /**
   * Loads all manufacturer options from the API only when the store is empty;
   * otherwise returns the cached entries without any network call.
   */
  loadManufacturerOptions: () => Promise<void>;
  /**
   * Inserts a newly created manufacturer into the cached options so it becomes
   * immediately selectable, without waiting for a full refetch.
   */
  addManufacturerOption: (option: ManufacturerOption) => void;
  /** Replaces an existing option, used when a manufacturer is renamed. */
  updateManufacturerOption: (option: ManufacturerOption) => void;
  /** Drops an option from the cache, used when a manufacturer is deleted. */
  removeManufacturerOption: (id: number) => void;
  reset: () => void;
}

const initialState = {
  manufacturerOptions: [],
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

export const useManufacturerOptionsStore = create<ManufacturerOptionsState>()(
  (set, get) => ({
    ...initialState,

    loadManufacturerOptions: async () => {
      if (get().manufacturerOptions.length > 0) return;
      if (get().isLoading) return;

      set({ isLoading: true, error: null });

      try {
        const response = await getManufacturerOptions();
        set({ manufacturerOptions: response.data, isLoading: false });
      } catch (err: unknown) {
        const message = extractErrorMessage(
          err,
          "Erreur lors du chargement des fabricants",
        );
        set({ error: message, isLoading: false });
      }
    },

    addManufacturerOption: (option) =>
      set((prev) => {
        // Ignore duplicates: the API already returned it on a concurrent load.
        if (prev.manufacturerOptions.some((o) => o.id === option.id)) {
          return prev;
        }
        return {
          manufacturerOptions: [...prev.manufacturerOptions, option].sort(
            (a, b) => a.name.localeCompare(b.name),
          ),
        };
      }),

    updateManufacturerOption: (option) =>
      set((prev) => ({
        manufacturerOptions: prev.manufacturerOptions
          .map((o) => (o.id === option.id ? option : o))
          .sort((a, b) => a.name.localeCompare(b.name)),
      })),

    removeManufacturerOption: (id) =>
      set((prev) => ({
        manufacturerOptions: prev.manufacturerOptions.filter(
          (o) => o.id !== id,
        ),
      })),

    reset: () => set(initialState),
  }),
);
