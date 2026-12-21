import { useState, useEffect, useCallback } from "react";
import { IconSelectOption } from "@/components/reusables/CustomSelect";
import {
  useConfirmedPurchaseRequestStore,
  usePendingPurchaseRequestStore,
} from "@/store/purchaseRequestsStore";
import {
  PurchaseRequestFilterLabels,
  PurchaseRequestFilters,
} from "@/models/purchaseRequest.model";
import { useRemoteProductOptions } from "@/hooks/articles/useRemoteProductOptions";
import axios from "axios";
import { toast } from "sonner";

interface UseFilterPurchaseRequestsModalReturn {
  dateFromInput: string;
  setDateFromInput: (value: string) => void;
  dateToInput: string;
  setDateToInput: (value: string) => void;
  productInput: string;
  setProductInput: (value: string) => void;

  productOptions: IconSelectOption[];
  loadingProducts: boolean;
  productsError: string | null;
  hasMoreProducts: boolean;
  loadingMoreProducts: boolean;
  handleProductOpen: () => void;
  handleProductSearch: (query: string) => Promise<void>;
  handleProductLoadMore: () => void;

  isLoading: boolean;
  error: string | null;
  handleApply: () => Promise<void>;
  handleReset: () => Promise<void>;
  clearError: () => void;
}

export function useFilterPurchaseRequestsModal(
  confirmed: boolean,
  onClose: () => void,
): UseFilterPurchaseRequestsModalReturn {
  const getStore = () =>
    confirmed
      ? useConfirmedPurchaseRequestStore.getState()
      : usePendingPurchaseRequestStore.getState();
  const pendingFilters = usePendingPurchaseRequestStore((s) => s.filters);
  const confirmedFilters = useConfirmedPurchaseRequestStore((s) => s.filters);
  const storeFilters = confirmed ? confirmedFilters : pendingFilters;

  const [dateFromInput, setDateFromInput] = useState("");
  const [dateToInput, setDateToInput] = useState("");
  const [productInput, setProductInput] = useState("");

  useEffect(() => {
    if (storeFilters) {
      if (storeFilters.dateFrom) setDateFromInput(storeFilters.dateFrom);
      if (storeFilters.dateTo) setDateToInput(storeFilters.dateTo);
      if (storeFilters.productId !== undefined)
        setProductInput(String(storeFilters.productId));
    }
  }, [storeFilters]);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    options: productOptions,
    isLoading: loadingProducts,
    isLoadingMore: loadingMoreProducts,
    hasMore: hasMoreProducts,
    error: productsError,
    handleOpen: handleProductOpen,
    handleSearch: handleProductSearch,
    loadMore: handleProductLoadMore,
  } = useRemoteProductOptions({
    selectedId: productInput ? Number(productInput) : null,
  });

  const buildFilterFromInputs = useCallback((): PurchaseRequestFilters => {
    const filters: PurchaseRequestFilters = {};
    if (dateFromInput.trim()) filters.dateFrom = dateFromInput.trim();
    if (dateToInput.trim()) filters.dateTo = dateToInput.trim();
    if (productInput.trim()) filters.productId = Number(productInput);
    return filters;
  }, [dateFromInput, dateToInput, productInput]);

  const handleApply = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const filters = buildFilterFromInputs();

      const currentState = getStore();
      const previousFilters = currentState.filters;
      const previousLabels = currentState.filterLabels;

      const labels: PurchaseRequestFilterLabels = {};
      if (filters.dateFrom !== undefined) labels.dateFrom = filters.dateFrom;
      if (filters.dateTo !== undefined) labels.dateTo = filters.dateTo;
      if (filters.productId !== undefined) {
        const value = productInput.trim();
        const previousValue = previousFilters?.productId;
        const resolved =
          previousValue !== undefined &&
          String(previousValue) === value &&
          previousLabels.productId
            ? previousLabels.productId
            : (productOptions.find(
                (option) => String(option.value) === value,
              )?.label ?? `#${value}`);
        labels.productId = resolved;
      }

      await getStore().applyFilters(filters, labels);
      toast.success("Filtres appliqués avec succès");
      onClose();
    } catch (err) {
      const msg = axios.isAxiosError(err)
        ? err.response?.data?.message || err.message
        : "Erreur lors de l'application des filtres";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [
    buildFilterFromInputs,
    onClose,
    productInput,
    productOptions,
    confirmed,
  ]);

  const handleReset = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setDateFromInput("");
    setDateToInput("");
    setProductInput("");
    try {
      await getStore().clearFilters();
      toast.success("Filtres réinitialisés avec succès");
      onClose();
    } catch (err) {
      const msg = axios.isAxiosError(err)
        ? err.response?.data?.message || err.message
        : "Erreur lors de la réinitialisation des filtres";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [onClose, confirmed]);

  const clearError = useCallback(() => setError(null), []);

  return {
    dateFromInput,
    setDateFromInput,
    dateToInput,
    setDateToInput,
    productInput,
    setProductInput,
    productOptions,
    loadingProducts,
    productsError,
    hasMoreProducts,
    loadingMoreProducts,
    handleProductOpen,
    handleProductSearch,
    handleProductLoadMore,
    isLoading,
    error,
    handleApply,
    handleReset,
    clearError,
  };
}
