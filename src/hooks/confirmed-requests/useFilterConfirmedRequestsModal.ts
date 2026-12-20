// src/hooks/confirmed-requests/useFilterConfirmedRequestsModal.ts
import { useState, useEffect, useCallback } from "react";
import { IconSelectOption } from "@/components/reusables/CustomSelect";
import { useConfirmedRequestStore } from "@/store/confirmedRequestsStore";
import {
  ProductRequestFilters,
  RequestAdvancedFilterKey,
  RequestFilterLabels,
} from "@/models/request.model";
import { useRemoteSiteOptions } from "@/hooks/sites/useRemoteSiteOptions";
import { useRemoteProductOptions } from "@/hooks/articles/useRemoteProductOptions";
import { useRemoteAccountOptions } from "@/hooks/accounts/useRemoteAccountOptions";
import axios from "axios";
import { toast } from "sonner";

interface UseFilterConfirmedRequestsModalReturn {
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

export function useFilterConfirmedRequestsModal(
  onClose: () => void,
): UseFilterConfirmedRequestsModalReturn {
  const storeFilters = useConfirmedRequestStore((s) => s.filters);

  // Local form state
  const [constructionSiteInput, setConstructionSiteInput] = useState("");
  const [dateFromInput, setDateFromInput] = useState("");
  const [dateToInput, setDateToInput] = useState("");
  const [productInput, setProductInput] = useState("");
  const [accountInput, setAccountInput] = useState("");

  // Init from existing store filters
  useEffect(() => {
    if (storeFilters) {
      if (storeFilters.constructionSiteId !== undefined)
        setConstructionSiteInput(String(storeFilters.constructionSiteId));
      if (storeFilters.dateFrom) setDateFromInput(storeFilters.dateFrom);
      if (storeFilters.dateTo) setDateToInput(storeFilters.dateTo);
      if (storeFilters.productId !== undefined)
        setProductInput(String(storeFilters.productId));
      if (storeFilters.accountId !== undefined)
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

  const buildFilterFromInputs = useCallback((): ProductRequestFilters => {
    const filters: ProductRequestFilters = {};
    if (constructionSiteInput.trim())
      filters.constructionSiteId = Number(constructionSiteInput);
    if (dateFromInput.trim()) filters.dateFrom = dateFromInput.trim();
    if (dateToInput.trim()) filters.dateTo = dateToInput.trim();
    if (productInput.trim()) filters.productId = Number(productInput);
    if (accountInput.trim()) filters.accountId = Number(accountInput);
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

      const currentState = useConfirmedRequestStore.getState();
      const previousFilters = currentState.filters;
      const previousLabels = currentState.filterLabels;

      const resolveOptionLabel = (
        key: RequestAdvancedFilterKey,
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

      const labels: RequestFilterLabels = {};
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

      await useConfirmedRequestStore.getState().applyFilters(filters, labels);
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
    constructionSiteInput,
    constructionSiteOptions,
    productInput,
    productOptions,
    accountInput,
    accountOptions,
  ]);

  const handleReset = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    // Clear local inputs
    setConstructionSiteInput("");
    setDateFromInput("");
    setDateToInput("");
    setProductInput("");
    setAccountInput("");
    try {
      await useConfirmedRequestStore.getState().clearFilters();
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
