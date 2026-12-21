import { useState, useCallback } from "react";
import { useConstructionSiteStore } from "@/store/constructionSiteStore";
import { useRemoteManagerOptions } from "@/hooks/sites/useRemoteManagerOptions";
import { IconSelectOption } from "@/components/reusables/CustomSelect";
import type {
  ConstructionSiteStatus,
  SiteAdvancedFilterKey,
  SiteFilterLabels,
} from "@/models/ConstructionSite.model";
import { SITE_STATUS_LABELS } from "@/lib/site-status";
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
  /** Local selected status */
  statusInput: ConstructionSiteStatus | undefined;
  /** Setter for the local status */
  setStatusInput: (value: ConstructionSiteStatus | undefined) => void;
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
  const { addressFilter, managerIdFilter, statusFilter, filterLabels } =
    useConstructionSiteStore();

  const [addressInput, setAddressInput] = useState(addressFilter);
  const [managerIdInput, setManagerIdInput] = useState<number | undefined>(
    managerIdFilter,
  );
  const [statusInput, setStatusInput] = useState<
    ConstructionSiteStatus | undefined
  >(statusFilter);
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
    selected:
      managerIdInput !== undefined
        ? [
            {
              id: managerIdInput,
              label:
                managerIdInput === managerIdFilter
                  ? filterLabels.managerId
                  : undefined,
            },
          ]
        : [],
  });

  const handleApply = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const store = useConstructionSiteStore.getState();
      const previousManagerId = store.managerIdFilter;
      const previousLabels = store.filterLabels;
      const previousManagerLabel = previousLabels.managerId;

      const resolveManagerLabel = (
        key: SiteAdvancedFilterKey,
        rawValue: number | undefined,
        options: IconSelectOption[],
      ): string | undefined => {
        if (rawValue === undefined || rawValue === null) return undefined;
        const value = String(rawValue);
        if (
          previousManagerId !== undefined &&
          String(previousManagerId) === value &&
          previousManagerLabel
        ) {
          return previousManagerLabel;
        }
        return (
          options.find((option) => String(option.value) === value)?.label ??
          `#${value}`
        );
      };

      const labels: SiteFilterLabels = {};
      const trimmedAddress = addressInput.trim();
      if (trimmedAddress) labels.address = trimmedAddress;
      if (managerIdInput !== undefined) {
        labels.managerId = resolveManagerLabel(
          "managerId",
          managerIdInput,
          managerOptions,
        );
      }
      if (statusInput) {
        labels.status = SITE_STATUS_LABELS[statusInput] ?? statusInput;
      }

      store.setAddressFilter(addressInput);
      store.setManagerIdFilter(managerIdInput);
      store.setStatusFilter(statusInput);
      await store.applyFilters(labels);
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
  }, [
    addressInput,
    managerIdInput,
    statusInput,
    managerOptions,
    onClose,
  ]);

  const handleReset = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setAddressInput("");
    setManagerIdInput(undefined);
    setStatusInput(undefined);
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
    statusInput,
    setStatusInput,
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
