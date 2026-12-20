import { useState, useEffect, useCallback } from "react";
import { IconSelectOption } from "@/components/reusables/CustomSelect";
import { useConfirmedExportStore } from "@/store/confirmedExportsStore";
import {
  EXPORT_TYPE_LABELS,
  ExportAdvancedFilterKey,
  ExportFilterLabels,
  ExportFilters,
  ExportType,
} from "@/models/export.model";
import { getAllWarehouses } from "@/services/warehouse.service";
import { useRemoteSiteOptions } from "@/hooks/sites/useRemoteSiteOptions";
import { useRemoteProductOptions } from "@/hooks/articles/useRemoteProductOptions";
import { useRemoteAccountOptions } from "@/hooks/accounts/useRemoteAccountOptions";
import axios from "axios";
import { toast } from "sonner";

interface UseFilterConfirmedExportsModalReturn {
  // Local form state
  exportTypeInput: string;
  setExportTypeInput: (value: string) => void;
  warehouseInput: string;
  setWarehouseInput: (value: string) => void;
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

  // Warehouse options
  warehouseOptions: IconSelectOption[];
  loadingWarehouses: boolean;
  warehousesError: string | null;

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

  // Actions
  isLoading: boolean;
  error: string | null;
  handleApply: () => Promise<void>;
  handleReset: () => Promise<void>;
  clearError: () => void;
}

export function useFilterConfirmedExportsModal(
  onClose: () => void,
): UseFilterConfirmedExportsModalReturn {
  const storeFilters = useConfirmedExportStore((s) => s.filters);

  // ── Local form state ────────────────────────────
  const [exportTypeInput, setExportTypeInput] = useState("");
  const [warehouseInput, setWarehouseInput] = useState("");
  const [constructionSiteInput, setConstructionSiteInput] = useState("");
  const [dateFromInput, setDateFromInput] = useState("");
  const [dateToInput, setDateToInput] = useState("");
  const [productInput, setProductInput] = useState("");
  const [accountInput, setAccountInput] = useState("");

  // ── Initialise local state from existing store filters ──
  useEffect(() => {
    if (storeFilters) {
      if (storeFilters.exportType !== undefined)
        setExportTypeInput(storeFilters.exportType);
      if (storeFilters.warehouseId !== undefined)
        setWarehouseInput(String(storeFilters.warehouseId));
      if (storeFilters.constructionSiteId !== undefined)
        setConstructionSiteInput(String(storeFilters.constructionSiteId));
      if (storeFilters.dateFrom !== undefined)
        setDateFromInput(storeFilters.dateFrom);
      if (storeFilters.dateTo !== undefined)
        setDateToInput(storeFilters.dateTo);
      if (storeFilters.productId !== undefined)
        setProductInput(String(storeFilters.productId));
      if (storeFilters.accountId !== undefined)
        setAccountInput(String(storeFilters.accountId));
    }
  }, [storeFilters]);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Warehouse state ─────────────────────────────
  const [warehouseOptions, setWarehouseOptions] = useState<IconSelectOption[]>(
    [],
  );
  const [loadingWarehouses, setLoadingWarehouses] = useState(false);
  const [warehousesError, setWarehousesError] = useState<string | null>(null);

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

  // ── Load warehouses on mount (not paginated) ────
  useEffect(() => {
    loadWarehousesFromApi();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── API loaders ─────────────────────────────────

  const loadWarehousesFromApi = async () => {
    setLoadingWarehouses(true);
    setWarehousesError(null);

    try {
      const response = await getAllWarehouses();
      const items = response.data;
      setWarehouseOptions(items.map((w) => ({ value: w.id, label: w.name })));
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response) {
          const apiMessage = (err.response.data as { message?: string })
            ?.message;
          setWarehousesError(
            apiMessage || "Erreur lors du chargement des dépôts",
          );
        } else {
          setWarehousesError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        }
      } else {
        setWarehousesError("Erreur lors du chargement des dépôts");
      }
    } finally {
      setLoadingWarehouses(false);
    }
  };

  // ── Build filters from local inputs ─────────────
  const buildFilterFromInputs = useCallback((): ExportFilters => {
    const filters: ExportFilters = {};

    if (exportTypeInput.trim()) {
      filters.exportType = exportTypeInput.trim() as ExportType;
    }
    if (warehouseInput.trim()) {
      filters.warehouseId = Number(warehouseInput);
    }
    if (constructionSiteInput.trim()) {
      filters.constructionSiteId = Number(constructionSiteInput);
    }
    if (dateFromInput.trim()) {
      filters.dateFrom = dateFromInput.trim();
    }
    if (dateToInput.trim()) {
      filters.dateTo = dateToInput.trim();
    }
    if (productInput.trim()) {
      filters.productId = Number(productInput);
    }
    if (accountInput.trim()) {
      filters.accountId = Number(accountInput);
    }

    return filters;
  }, [
    exportTypeInput,
    warehouseInput,
    constructionSiteInput,
    dateFromInput,
    dateToInput,
    productInput,
    accountInput,
  ]);

  // ── Apply filters ───────────────────────────────
  const handleApply = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const filters = buildFilterFromInputs();

      const currentState = useConfirmedExportStore.getState();
      const previousFilters = currentState.filters;
      const previousLabels = currentState.filterLabels;

      const resolveOptionLabel = (
        key: ExportAdvancedFilterKey,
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

      const labels: ExportFilterLabels = {};
      if (filters.exportType !== undefined) {
        labels.exportType = EXPORT_TYPE_LABELS[filters.exportType];
      }
      if (filters.warehouseId !== undefined) {
        labels.warehouseId = resolveOptionLabel(
          "warehouseId",
          warehouseInput,
          warehouseOptions,
        );
      }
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

      await useConfirmedExportStore.getState().applyFilters(filters, labels);
      toast.success("Filtres appliqués avec succès");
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
    buildFilterFromInputs,
    onClose,
    warehouseInput,
    warehouseOptions,
    constructionSiteInput,
    constructionSiteOptions,
    productInput,
    productOptions,
    accountInput,
    accountOptions,
  ]);

  // ── Reset filters ───────────────────────────────
  const handleReset = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    // Clear local inputs
    setExportTypeInput("");
    setWarehouseInput("");
    setConstructionSiteInput("");
    setDateFromInput("");
    setDateToInput("");
    setProductInput("");
    setAccountInput("");

    try {
      await useConfirmedExportStore.getState().clearFilters();
      toast.success("Filtres réinitialisés avec succès");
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
  }, [onClose]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    // Local form state
    exportTypeInput,
    setExportTypeInput,
    warehouseInput,
    setWarehouseInput,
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

    // Warehouse
    warehouseOptions,
    loadingWarehouses,
    warehousesError,

    // Construction site
    constructionSiteOptions,
    loadingConstructionSites,
    constructionSitesError,
    hasMoreConstructionSites,
    loadingMoreConstructionSites,
    handleConstructionSiteOpen,
    handleConstructionSiteSearch,
    handleConstructionSiteLoadMore,

    // Product
    productOptions,
    loadingProducts,
    productsError,
    hasMoreProducts,
    loadingMoreProducts,
    handleProductOpen,
    handleProductSearch,
    handleProductLoadMore,

    // Account
    accountOptions,
    loadingAccounts,
    accountsError,
    hasMoreAccounts,
    loadingMoreAccounts,
    handleAccountOpen,
    handleAccountSearch,
    handleAccountLoadMore,

    // Actions
    isLoading,
    error,
    handleApply,
    handleReset,
    clearError,
  };
}
