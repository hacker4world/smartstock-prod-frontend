import { useState, useCallback } from "react";
import { useCategoryStore } from "@/store/categoryStore";
import { useRemoteFamilyOptions } from "@/hooks/families/useRemoteFamilyOptions";
import { useRemoteSubfamilyOptions } from "@/hooks/subfamilies/useRemoteSubfamilyOptions";
import { IconSelectOption } from "@/components/reusables/CustomSelect";
import axios from "axios";
import { toast } from "sonner";

interface UseFilterCategoriesModalReturn {
  /** Local state for the selected family ID */
  selectedFamilyId: string;
  /** Setter for the local family ID input */
  setSelectedFamilyId: (value: string) => void;
  /** Updates the family and clears the subfamily when the family changes */
  handleFamilyChange: (value: string) => void;
  /** Local state for the selected subfamily ID */
  selectedSubfamilyId: string;
  /** Setter for the local subfamily ID input */
  setSelectedSubfamilyId: (value: string) => void;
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
  /** Subfamily options for the CustomSelect (filtered by selected family) */
  subfamilyOptions: IconSelectOption[];
  /** Whether subfamilies are still loading */
  loadingSubfamilies: boolean;
  /** Error loading subfamilies (shown below the select) */
  subfamilyError: string | null;
  /** Whether another page of subfamilies can be loaded */
  hasMoreSubfamilies: boolean;
  /** Whether more subfamilies are currently loading */
  loadingMoreSubfamilies: boolean;
  /** Refreshes the subfamily options when the dropdown opens */
  handleSubfamilyOpen: () => void;
  /** Searches subfamilies by name */
  handleSubfamilySearch: (query: string) => Promise<void>;
  /** Appends the next page of subfamilies */
  handleSubfamilyLoadMore: () => void;
  /** Applies the filters and closes the modal */
  handleApply: () => Promise<void>;
  /** Resets the filters and closes the modal */
  handleReset: () => Promise<void>;
  /** Clears the local error */
  clearError: () => void;
}

export function useFilterCategoriesModal(
  onClose: () => void,
): UseFilterCategoriesModalReturn {
  const { subfamilyFilter, clearFilters } = useCategoryStore();

  const [selectedFamilyId, setSelectedFamilyId] = useState("");
  const [selectedSubfamilyId, setSelectedSubfamilyId] =
    useState(subfamilyFilter);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const selectedFamilyNumericId = selectedFamilyId
    ? Number(selectedFamilyId)
    : null;
  const selectedSubfamilyNumericId = selectedSubfamilyId
    ? Number(selectedSubfamilyId)
    : null;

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

  // ── Subfamily state (fetched from the API, scoped to the selected family) ──
  const {
    options: subfamilyOptions,
    isLoading: loadingSubfamilies,
    isLoadingMore: loadingMoreSubfamilies,
    hasMore: hasMoreSubfamilies,
    error: subfamilyError,
    handleOpen: handleSubfamilyOpen,
    handleSearch: handleSubfamilySearch,
    loadMore: handleSubfamilyLoadMore,
    reset: resetSubfamilyOptions,
  } = useRemoteSubfamilyOptions({
    selectedId: selectedSubfamilyNumericId,
    familyId: selectedFamilyNumericId,
  });

  const handleFamilyChange = useCallback(
    (value: string) => {
      setSelectedFamilyId(value);
      if (value !== selectedFamilyId) {
        setSelectedSubfamilyId("");
      }
    },
    [selectedFamilyId],
  );

  const handleApply = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Set the subfamily filter in the store
      useCategoryStore.getState().setSubfamilyFilter(selectedSubfamilyId);

      // Apply filters (this will read subfamilyFilter from the store)
      await useCategoryStore.getState().applyFilters();

      // Check if the store captured an error during applyFilters
      const storeError = useCategoryStore.getState().error;
      if (storeError) {
        setError(storeError);
        useCategoryStore.getState().clearError();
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
  }, [selectedSubfamilyId, onClose]);

  const handleReset = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setSelectedFamilyId("");
    setSelectedSubfamilyId("");
    resetFamilyOptions();
    resetSubfamilyOptions();

    try {
      await clearFilters();

      // Check if the store captured an error during clearFilters
      const storeError = useCategoryStore.getState().error;
      if (storeError) {
        setError(storeError);
        useCategoryStore.getState().clearError();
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
  }, [onClose, clearFilters, resetFamilyOptions, resetSubfamilyOptions]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    selectedFamilyId,
    setSelectedFamilyId,
    handleFamilyChange,
    selectedSubfamilyId,
    setSelectedSubfamilyId,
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
    subfamilyOptions,
    loadingSubfamilies,
    subfamilyError,
    hasMoreSubfamilies,
    loadingMoreSubfamilies,
    handleSubfamilyOpen,
    handleSubfamilySearch,
    handleSubfamilyLoadMore,
    handleApply,
    handleReset,
    clearError,
  };
}
