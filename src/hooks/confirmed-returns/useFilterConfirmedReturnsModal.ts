// src/hooks/confirmed-returns/useFilterConfirmedReturnsModal.ts
import { useState, useEffect, useCallback } from "react";
import { IconSelectOption } from "@/components/reusables/CustomSelect";
import { useConfirmedReturnStore } from "@/store/confirmedReturnsStore";
import { ReturnAdvancedFilterKey, ReturnFilterLabels, ReturnFilters } from "@/models/return.model";
import { useRemoteSiteOptions } from "@/hooks/sites/useRemoteSiteOptions";
import { useRemoteProductOptions } from "@/hooks/articles/useRemoteProductOptions";
import { useRemoteAccountOptions } from "@/hooks/accounts/useRemoteAccountOptions";
import axios from "axios";
import { toast } from "sonner";

interface UseFilterConfirmedReturnsModalReturn {
  constructionSiteInput: string;
  setConstructionSiteInput: (value: string) => void;
  dateFromInput: string;
  setDateFromInput: (value: string) => void;
  dateToInput: string;
  setDateToInput: (value: string) => void;
  productInput: string;
  setProductInput: (value: string) => void;
  accountInput: string;
  setAccountInput: (value: string) => void;

  // Construction site options
  constructionSiteOptions: IconSelectOption[];
  loadingConstructionSites: boolean;
  constructionSitesError: string | null;
  hasMoreConstructionSites: boolean;
  loadingMoreConstructionSites: boolean;
  handleConstructionSiteOpen: () => void;
  handleConstructionSiteSearch: (query: string) => Promise<void>;
  handleConstructionSiteLoadMore: () => void;

  // Product options
  productOptions: IconSelectOption[];
  loadingProducts: boolean;
  productsError: string | null;
  hasMoreProducts: boolean;
  loadingMoreProducts: boolean;
  handleProductOpen: () => void;
  handleProductSearch: (query: string) => Promise<void>;
  handleProductLoadMore: () => void;

  // Account options
  accountOptions: IconSelectOption[];
  loadingAccounts: boolean;
  accountsError: string | null;
  hasMoreAccounts: boolean;
  loadingMoreAccounts: boolean;
  handleAccountOpen: () => void;
  handleAccountSearch: (query: string) => Promise<void>;
  handleAccountLoadMore: () => void;

  isLoading: boolean;
  error: string | null;
  handleApply: () => Promise<void>;
  handleReset: () => Promise<void>;
  clearError: () => void;
}

export function useFilterConfirmedReturnsModal(
  onClose: () => void,
): UseFilterConfirmedReturnsModalReturn {
  const storeFilters = useConfirmedReturnStore((s) => s.filters);

  const [constructionSiteInput, setConstructionSiteInput] = useState("");
  const [dateFromInput, setDateFromInput] = useState("");
  const [dateToInput, setDateToInput] = useState("");
  const [productInput, setProductInput] = useState("");
  const [accountInput, setAccountInput] = useState("");

  // Initialize from existing filters
  useEffect(() => {
    if (storeFilters) {
      if (storeFilters.constructionSiteId)
        setConstructionSiteInput(String(storeFilters.constructionSiteId));
      if (storeFilters.dateFrom) setDateFromInput(storeFilters.dateFrom);
      if (storeFilters.dateTo) setDateToInput(storeFilters.dateTo);
      if (storeFilters.productId)
        setProductInput(String(storeFilters.productId));
      if (storeFilters.accountId)
        setAccountInput(String(storeFilters.accountId));
    }
  }, [storeFilters]);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Construction site / product / account options (API on open / search) ──
  const {
    options: constructionSiteOptions,
    isLoading: loadingConstructionSites,
    isLoadingMore: loadingMoreConstructionSites,
    hasMore: hasMoreConstructionSites,
    error: constructionSitesError,
    handleOpen: handleConstructionSiteOpen,
    handleSearch: handleConstructionSiteSearch,
    loadMore: handleConstructionSiteLoadMore,
  } = useRemoteSiteOptions({
    selectedId: constructionSiteInput ? Number(constructionSiteInput) : null,
  });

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

  const {
    options: accountOptions,
    isLoading: loadingAccounts,
    isLoadingMore: loadingMoreAccounts,
    hasMore: hasMoreAccounts,
    error: accountsError,
    handleOpen: handleAccountOpen,
    handleSearch: handleAccountSearch,
    loadMore: handleAccountLoadMore,
  } = useRemoteAccountOptions({
    selectedId: accountInput ? Number(accountInput) : null,
  });

  const buildFilterFromInputs = useCallback((): ReturnFilters => {
    const filters: ReturnFilters = {};
    if (constructionSiteInput)
      filters.constructionSiteId = Number(constructionSiteInput);
    if (dateFromInput) filters.dateFrom = dateFromInput;
    if (dateToInput) filters.dateTo = dateToInput;
    if (productInput) filters.productId = Number(productInput);
    if (accountInput) filters.accountId = Number(accountInput);
    return filters;
  }, [
    constructionSiteInput,
    dateFromInput,
    dateToInput,
    productInput,
    accountInput,
  ]);

  const handleApply = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const filters = buildFilterFromInputs();

      const currentState = useConfirmedReturnStore.getState();
      const previousFilters = currentState.filters;
      const previousLabels = currentState.filterLabels;

      const resolveOptionLabel = (
        key: ReturnAdvancedFilterKey,
        rawValue: string,
        options: IconSelectOption[],
      ): string | undefined => {
        const value = rawValue.trim();
        if (!value) return undefined;
        const previousValue = previousFilters?.[key];
        if (
          previousValue !== undefined &&
          String(previousValue) === value &&
          previousLabels[key]
        ) {
          return previousLabels[key];
        }
        return (
          options.find((option) => String(option.value) === value)?.label ??
          `#${value}`
        );
      };

      const labels: ReturnFilterLabels = {};
      if (filters.constructionSiteId !== undefined) {
        labels.constructionSiteId = resolveOptionLabel(
          "constructionSiteId",
          constructionSiteInput,
          constructionSiteOptions,
        );
      }
      if (filters.dateFrom !== undefined) labels.dateFrom = filters.dateFrom;
      if (filters.dateTo !== undefined) labels.dateTo = filters.dateTo;
      if (filters.productId !== undefined) {
        labels.productId = resolveOptionLabel(
          "productId",
          productInput,
          productOptions,
        );
      }
      if (filters.accountId !== undefined) {
        labels.accountId = resolveOptionLabel(
          "accountId",
          accountInput,
          accountOptions,
        );
      }

      await useConfirmedReturnStore.getState().applyFilters(filters, labels);
      toast.success("Filtres appliqués avec succès");
      onClose();
    } catch (err: unknown) {
      const msg = axios.isAxiosError(err)
        ? err.response?.data?.message || err.message
        : "Erreur lors de l'application des filtres";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [
    buildFilterFromInputs,
    accountInput,
    accountOptions,
    constructionSiteInput,
    constructionSiteOptions,
    productInput,
    productOptions,
    onClose,
  ]);

  const handleReset = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setConstructionSiteInput("");
    setDateFromInput("");
    setDateToInput("");
    setProductInput("");
    setAccountInput("");
    try {
      await useConfirmedReturnStore.getState().clearFilters();
      toast.success("Filtres réinitialisés avec succès");
      onClose();
    } catch (err: unknown) {
      const msg = axios.isAxiosError(err)
        ? err.response?.data?.message || err.message
        : "Erreur lors de la réinitialisation";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [onClose]);

  const clearError = useCallback(() => setError(null), []);

  return {
    constructionSiteInput,
    setConstructionSiteInput,
    dateFromInput,
    setDateFromInput,
    dateToInput,
    setDateToInput,
    productInput,
    setProductInput,
    accountInput,
    setAccountInput,
    constructionSiteOptions,
    loadingConstructionSites,
    constructionSitesError,
    hasMoreConstructionSites,
    loadingMoreConstructionSites,
    handleConstructionSiteOpen,
    handleConstructionSiteSearch,
    handleConstructionSiteLoadMore,
    productOptions,
    loadingProducts,
    productsError,
    hasMoreProducts,
    loadingMoreProducts,
    handleProductOpen,
    handleProductSearch,
    handleProductLoadMore,
    accountOptions,
    loadingAccounts,
    accountsError,
    hasMoreAccounts,
    loadingMoreAccounts,
    handleAccountOpen,
    handleAccountSearch,
    handleAccountLoadMore,
    isLoading,
    error,
    handleApply,
    handleReset,
    clearError,
  };
}
