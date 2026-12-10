import { useState, useCallback } from "react";
import { useConstructionSiteStore } from "@/store/constructionSiteStore";
import { useRemoteManagerOptions } from "@/hooks/sites/useRemoteManagerOptions";
import { IconSelectOption } from "@/components/reusables/CustomSelect";
import axios from "axios";
import { toast } from "sonner";

interface UseFilterSitesModalReturn {
  /** Local input value for the address filter */
  addressInput: string;
  /** Setter for the local address input */
  setAddressInput: (value: string) => void;
  /** Local selected manager ID */
  managerIdInput: number | undefined;
  /** Setter for the local manager ID */
  setManagerIdInput: (value: number | undefined) => void;
  /** Manager options for the CustomSelect */
  managerOptions: IconSelectOption[];
  /** Whether managers are loading */
  loadingManagers: boolean;
  /** Manager loading error message */
  managerError: string | null;
  /** Whether another page of managers can be loaded */
  hasMoreManagers: boolean;
  /** Whether more managers are currently loading */
  loadingMoreManagers: boolean;
  /** Refreshes the manager options when the dropdown opens */
  handleManagerOpen: () => void;
  /** Callback when user searches for a manager */
  handleManagerSearch: (query: string) => Promise<void>;
  /** Appends the next page of managers */
  handleManagerLoadMore: () => void;
  /** Whether the filter operation is loading */
  isLoading: boolean;
  /** Error message to display in the modal (or null) */
  error: string | null;
  /** Clears the local error */
  clearError: () => void;
  /** Applies the filters and closes the modal */
  handleApply: () => Promise<void>;
  /** Resets the filters and closes the modal */
  handleReset: () => Promise<void>;
}

export function useFilterSitesModal(
  onClose: () => void,
): UseFilterSitesModalReturn {
  const { addressFilter, managerIdFilter } = useConstructionSiteStore();

  const [addressInput, setAddressInput] = useState(addressFilter);
  const [managerIdInput, setManagerIdInput] = useState<number | undefined>(
    managerIdFilter,
  );
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // ── Manager state (fetched from the API on open / search, never cached) ──
  const {
    options: managerOptions,
    isLoading: loadingManagers,
    isLoadingMore: loadingMoreManagers,
    hasMore: hasMoreManagers,
    error: managerError,
    handleOpen: handleManagerOpen,
    handleSearch: handleManagerSearch,
    loadMore: handleManagerLoadMore,
    reset: resetManagerOptions,
  } = useRemoteManagerOptions({
    selectedId: managerIdInput ?? null,
  });

  const handleApply = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const store = useConstructionSiteStore.getState();
      store.setAddressFilter(addressInput);
      store.setManagerIdFilter(managerIdInput);
      await store.applyFilters();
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
  }, [addressInput, managerIdInput, onClose]);

  const handleReset = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setAddressInput("");
    setManagerIdInput(undefined);
    resetManagerOptions();

    try {
      const store = useConstructionSiteStore.getState();
      await store.clearFilters();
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
  }, [onClose, resetManagerOptions]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    addressInput,
    setAddressInput,
    managerIdInput,
    setManagerIdInput,
    managerOptions,
    loadingManagers,
    managerError,
    hasMoreManagers,
    loadingMoreManagers,
    handleManagerOpen,
    handleManagerSearch,
    handleManagerLoadMore,
    isLoading,
    error,
    clearError,
    handleApply,
    handleReset,
  };
}
