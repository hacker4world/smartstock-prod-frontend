import { useState, useEffect, useCallback } from "react";
import { IconSelectOption } from "@/components/reusables/CustomSelect";
import { useConfirmedImportStore } from "@/store/confirmedImportsStore";
import { ImportFilters } from "@/models/import-export.dtos";
import { useRemoteSupplierOptions } from "@/hooks/suppliers/useRemoteSupplierOptions";
import { useRemoteManufacturerOptions } from "@/hooks/manufacturers/useRemoteManufacturerOptions";
import { useRemoteProductOptions } from "@/hooks/articles/useRemoteProductOptions";
import { useRemoteAccountOptions } from "@/hooks/accounts/useRemoteAccountOptions";
import axios from "axios";
import { toast } from "sonner";

interface UseFilterConfirmedImportsModalReturn {
  // Local form state
  supplierInput: string;
  setSupplierInput: (value: string) => void;
  manufacturerInput: string;
  setManufacturerInput: (value: string) => void;
  dateFromInput: string;
  setDateFromInput: (value: string) => void;
  dateToInput: string;
  setDateToInput: (value: string) => void;
  productInput: string;
  setProductInput: (value: string) => void;
  unitPriceFromInput: string;
  setUnitPriceFromInput: (value: string) => void;
  unitPriceToInput: string;
  setUnitPriceToInput: (value: string) => void;
  enteredStockFromInput: string;
  setEnteredStockFromInput: (value: string) => void;
  enteredStockToInput: string;
  setEnteredStockToInput: (value: string) => void;
  accountInput: string;
  setAccountInput: (value: string) => void;

  // Supplier options
  supplierOptions: IconSelectOption[];
  loadingSuppliers: boolean;
  suppliersError: string | null;
  hasMoreSuppliers: boolean;
  loadingMoreSuppliers: boolean;
  handleSupplierOpen: () => void;
  handleSupplierSearch: (query: string) => Promise<void>;
  handleSupplierLoadMore: () => void;

  // Manufacturer options
  manufacturerOptions: IconSelectOption[];
  loadingManufacturers: boolean;
  manufacturersError: string | null;
  hasMoreManufacturers: boolean;
  loadingMoreManufacturers: boolean;
  handleManufacturerOpen: () => void;
  handleManufacturerSearch: (query: string) => Promise<void>;
  handleManufacturerLoadMore: () => void;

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

export function useFilterConfirmedImportsModal(
  onClose: () => void,
): UseFilterConfirmedImportsModalReturn {
  const storeFilters = useConfirmedImportStore((s) => s.filters);

  // ── Local form state ────────────────────────────
  const [supplierInput, setSupplierInput] = useState("");
  const [manufacturerInput, setManufacturerInput] = useState("");
  const [dateFromInput, setDateFromInput] = useState("");
  const [dateToInput, setDateToInput] = useState("");
  const [productInput, setProductInput] = useState("");
  const [unitPriceFromInput, setUnitPriceFromInput] = useState("");
  const [unitPriceToInput, setUnitPriceToInput] = useState("");
  const [enteredStockFromInput, setEnteredStockFromInput] = useState("");
  const [enteredStockToInput, setEnteredStockToInput] = useState("");
  const [accountInput, setAccountInput] = useState("");

  // ── Initialise local state from existing store filters ──
  useEffect(() => {
    if (storeFilters) {
      if (storeFilters.supplierId !== undefined)
        setSupplierInput(String(storeFilters.supplierId));
      if (storeFilters.manufacturerId !== undefined)
        setManufacturerInput(String(storeFilters.manufacturerId));
      if (storeFilters.dateFrom !== undefined)
        setDateFromInput(storeFilters.dateFrom);
      if (storeFilters.dateTo !== undefined)
        setDateToInput(storeFilters.dateTo);
      if (storeFilters.productId !== undefined)
        setProductInput(String(storeFilters.productId));
      if (storeFilters.unitPriceFrom !== undefined)
        setUnitPriceFromInput(String(storeFilters.unitPriceFrom));
      if (storeFilters.unitPriceTo !== undefined)
        setUnitPriceToInput(String(storeFilters.unitPriceTo));
      if (storeFilters.enteredStockFrom !== undefined)
        setEnteredStockFromInput(String(storeFilters.enteredStockFrom));
      if (storeFilters.enteredStockTo !== undefined)
        setEnteredStockToInput(String(storeFilters.enteredStockTo));
      if (storeFilters.accountId !== undefined)
        setAccountInput(String(storeFilters.accountId));
    }
  }, [storeFilters]);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Relationship options (fetched from the API on open / search, never cached) ──
  const {
    options: supplierOptions,
    isLoading: loadingSuppliers,
    isLoadingMore: loadingMoreSuppliers,
    hasMore: hasMoreSuppliers,
    error: suppliersError,
    handleOpen: handleSupplierOpen,
    handleSearch: handleSupplierSearch,
    loadMore: handleSupplierLoadMore,
  } = useRemoteSupplierOptions({
    selectedId: supplierInput ? Number(supplierInput) : null,
  });

  const {
    options: manufacturerOptions,
    isLoading: loadingManufacturers,
    isLoadingMore: loadingMoreManufacturers,
    hasMore: hasMoreManufacturers,
    error: manufacturersError,
    handleOpen: handleManufacturerOpen,
    handleSearch: handleManufacturerSearch,
    loadMore: handleManufacturerLoadMore,
  } = useRemoteManufacturerOptions({
    selectedId: manufacturerInput ? Number(manufacturerInput) : null,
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

  // ── Account options (fetched from the API on open / search, never cached) ──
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

  // ── Build filters from local inputs ─────────────
  const buildFilterFromInputs = useCallback((): ImportFilters => {
    const filters: ImportFilters = {};

    if (supplierInput.trim()) {
      filters.supplierId = Number(supplierInput);
    }
    if (manufacturerInput.trim()) {
      filters.manufacturerId = Number(manufacturerInput);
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
    if (unitPriceFromInput.trim()) {
      filters.unitPriceFrom = Number(unitPriceFromInput);
    }
    if (unitPriceToInput.trim()) {
      filters.unitPriceTo = Number(unitPriceToInput);
    }
    if (enteredStockFromInput.trim()) {
      filters.enteredStockFrom = Number(enteredStockFromInput);
    }
    if (enteredStockToInput.trim()) {
      filters.enteredStockTo = Number(enteredStockToInput);
    }
    if (accountInput.trim()) {
      filters.accountId = Number(accountInput);
    }

    return filters;
  }, [
    supplierInput,
    manufacturerInput,
    dateFromInput,
    dateToInput,
    productInput,
    unitPriceFromInput,
    unitPriceToInput,
    enteredStockFromInput,
    enteredStockToInput,
    accountInput,
  ]);

  // ── Apply filters ───────────────────────────────
  const handleApply = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const filters = buildFilterFromInputs();
      await useConfirmedImportStore.getState().applyFilters(filters);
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
  }, [buildFilterFromInputs, onClose]);

  // ── Reset filters ───────────────────────────────
  const handleReset = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    // Clear local inputs
    setSupplierInput("");
    setManufacturerInput("");
    setDateFromInput("");
    setDateToInput("");
    setProductInput("");
    setUnitPriceFromInput("");
    setUnitPriceToInput("");
    setEnteredStockFromInput("");
    setEnteredStockToInput("");
    setAccountInput("");

    try {
      await useConfirmedImportStore.getState().clearFilters();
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
    supplierInput,
    setSupplierInput,
    manufacturerInput,
    setManufacturerInput,
    dateFromInput,
    setDateFromInput,
    dateToInput,
    setDateToInput,
    productInput,
    setProductInput,
    unitPriceFromInput,
    setUnitPriceFromInput,
    unitPriceToInput,
    setUnitPriceToInput,
    enteredStockFromInput,
    setEnteredStockFromInput,
    enteredStockToInput,
    setEnteredStockToInput,
    accountInput,
    setAccountInput,

    // Supplier
    supplierOptions,
    loadingSuppliers,
    suppliersError,
    hasMoreSuppliers,
    loadingMoreSuppliers,
    handleSupplierOpen,
    handleSupplierSearch,
    handleSupplierLoadMore,

    // Manufacturer
    manufacturerOptions,
    loadingManufacturers,
    manufacturersError,
    hasMoreManufacturers,
    loadingMoreManufacturers,
    handleManufacturerOpen,
    handleManufacturerSearch,
    handleManufacturerLoadMore,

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
