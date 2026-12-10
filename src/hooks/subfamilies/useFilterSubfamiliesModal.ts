import { useState, useCallback } from "react";
import { useSubfamilyStore } from "@/store/subfamilyStore";
import { useRemoteFamilyOptions } from "@/hooks/families/useRemoteFamilyOptions";
import { IconSelectOption } from "@/components/reusables/CustomSelect";
import axios from "axios";
import { toast } from "sonner";

interface UseFilterSubfamiliesModalReturn {
  /** Local state for the selected family ID */
  selectedFamilyId: string;
  /** Setter for the local family ID input */
  setSelectedFamilyId: (value: string) => void;
  /** Whether the filter operation is loading */
  isLoading: boolean;
  /** Error message to display in the modal (or null) */
  error: string | null;
  /** Family options for the CustomSelect */
  familyOptions: IconSelectOption[];
  /** Whether families are still loading */
  loadingFamilies: boolean;
  /** Error loading families (shown below the select) */
  familyError: string | null;
  /** Whether another page of families can be loaded */
  hasMoreFamilies: boolean;
  /** Whether more families are currently loading */
  loadingMoreFamilies: boolean;
  /** Refreshes the family options when the dropdown opens */
  handleFamilyOpen: () => void;
  /** Searches families by name */
  handleFamilySearch: (query: string) => Promise<void>;
  /** Appends the next page of families */
  handleFamilyLoadMore: () => void;
  /** Applies the filters and closes the modal */
  handleApply: () => Promise<void>;
  /** Resets the filters and closes the modal */
  handleReset: () => Promise<void>;
  /** Clears the local error */
  clearError: () => void;
}

export function useFilterSubfamiliesModal(
  onClose: () => void,
): UseFilterSubfamiliesModalReturn {
  const { familyFilter, clearFilters } = useSubfamilyStore();

  const [selectedFamilyId, setSelectedFamilyId] = useState(familyFilter);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // ── Family state (fetched from the API on open / search, never cached) ──
  const {
    options: familyOptions,
    isLoading: loadingFamilies,
    isLoadingMore: loadingMoreFamilies,
    hasMore: hasMoreFamilies,
    error: familyError,
    handleOpen: handleFamilyOpen,
    handleSearch: handleFamilySearch,
    loadMore: handleFamilyLoadMore,
    reset: resetFamilyOptions,
  } = useRemoteFamilyOptions();

  const handleApply = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Set the family filter in the store
      useSubfamilyStore.getState().setFamilyFilter(selectedFamilyId);

      // Apply filters (this will read familyFilter from the store)
      await useSubfamilyStore.getState().applyFilters();

      // Check if the store captured an error during applyFilters
      const storeError = useSubfamilyStore.getState().error;
      if (storeError) {
        setError(storeError);
        useSubfamilyStore.getState().clearError();
        return;
      }

      toast("Filtres appliqués avec succès");
      onClose();
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response?.data?.message) {
          setError(err.response.data.message);
        } else if (!err.response) {
          setError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        } else {
          setError("Erreur lors de l'application des filtres");
        }
      } else {
        setError("Erreur lors de l'application des filtres");
      }
    } finally {
      setIsLoading(false);
    }
  }, [selectedFamilyId, onClose]);

  const handleReset = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setSelectedFamilyId("");
    resetFamilyOptions();

    try {
      await clearFilters();

      // Check if the store captured an error during clearFilters
      const storeError = useSubfamilyStore.getState().error;
      if (storeError) {
        setError(storeError);
        useSubfamilyStore.getState().clearError();
        return;
      }

      toast("Filtres réinitialisés avec succès");
      onClose();
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response?.data?.message) {
          setError(err.response.data.message);
        } else if (!err.response) {
          setError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        } else {
          setError("Erreur lors de la réinitialisation des filtres");
        }
      } else {
        setError("Erreur lors de la réinitialisation des filtres");
      }
    } finally {
      setIsLoading(false);
    }
  }, [onClose, clearFilters, resetFamilyOptions]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    selectedFamilyId,
    setSelectedFamilyId,
    isLoading,
    error,
    familyOptions,
    loadingFamilies,
    familyError,
    hasMoreFamilies,
    loadingMoreFamilies,
    handleFamilyOpen,
    handleFamilySearch,
    handleFamilyLoadMore,
    handleApply,
    handleReset,
    clearError,
  };
}
