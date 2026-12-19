import { TvaModel } from "@/models/Tva.model";
import { getAllTva } from "@/services/tva.service";
import { create } from "zustand";
import { isAxiosError } from "axios";

interface TvaState {
  tvas: TvaModel[];
  isLoading: boolean;
  error: string | null;

  fetchTvas: () => Promise<void>;
  refreshTvas: () => Promise<void>;
  addTva: (tva: TvaModel) => void;
  updateTva: (id: number, data: Partial<TvaModel>) => void;
  removeTva: (id: number) => void;
  reset: () => void;
  clearError: () => void;
}

const initialState = {
  tvas: [],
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

export const useTvaStore = create<TvaState>()((set, get) => ({
  ...initialState,

  fetchTvas: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await getAllTva();
      set({ tvas: response.data, isLoading: false });
    } catch (err: unknown) {
      set({
        error: extractErrorMessage(err, "Erreur lors du chargement des TVA"),
        isLoading: false,
      });
    }
  },

  refreshTvas: async () => {
    if (get().isLoading) return;
    await get().fetchTvas();
  },

  addTva: (tva: TvaModel) => {
    set((prev) => ({ tvas: [...prev.tvas, tva] }));
  },

  updateTva: (id: number, data: Partial<TvaModel>) => {
    set((prev) => ({
      tvas: prev.tvas.map((t) => (t.id === id ? { ...t, ...data } : t)),
    }));
  },

  removeTva: (id: number) => {
    set((prev) => ({ tvas: prev.tvas.filter((t) => t.id !== id) }));
  },

  reset: () => {
    set({ ...initialState });
  },

  clearError: () => {
    set({ error: null });
  },
}));
