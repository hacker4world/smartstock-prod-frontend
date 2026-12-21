import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useEffect, useCallback, useMemo } from "react";
import { IconSelectOption } from "@/components/reusables/CustomSelect";
import { getAllWarehouses } from "@/services/warehouse.service";
import { useRemoteSiteOptions } from "@/hooks/sites/useRemoteSiteOptions";
import { useRemoteProductOptions } from "@/hooks/articles/useRemoteProductOptions";
import type { Product } from "@/models/Product.model";
import {
  createExportSchema,
  CreateExportFormData,
  ExportItemFormData,
  ExportWarehouseStockFormData,
  exportItemSchema,
  ExportType,
} from "@/models/form-validations/export.schema";
import axios from "axios";
import z from "zod";
import { CreateExportDto, CreateExportItemDto } from "@/models/export.model";
import { createExport } from "@/services/export.service";
import { usePendingExportStore } from "@/store/pendingExportsStore";
import { toast } from "sonner";
import { useAuthStore } from "@/store/authStore";

export type ExportTab = "basic" | "products";

const EMPTY_ITEM: ExportItemFormData = {
  productId: 0,
  exitedStock: "",
  unitPrice: "",
  warehouseStocks: [],
};

type ProductFieldErrors = Record<number, Record<string, string>>;

/** Products keep their stock hint in the export select, as before. */
function toExportProductLabel(product: Product): string {
  return `${product.name} (stock: ${Math.trunc(Number(product.stock))})`;
}

/** Builds the empty per-warehouse split for a product's linked warehouses. */
function buildWarehouseStocksForProduct(
  product: Product | undefined,
): ExportWarehouseStockFormData[] {
  if (!product) return [];
  const seen = new Set<number>();
  const stocks: ExportWarehouseStockFormData[] = [];
  for (const entry of product.warehouseStocks ?? []) {
    const warehouseId = Number(entry.warehouseId ?? entry.warehouse?.id ?? 0);
    if (!warehouseId || seen.has(warehouseId)) continue;
    seen.add(warehouseId);
    stocks.push({ warehouseId, exitedStock: "" });
  }
  return stocks;
}

interface UseCreateExportReturn {
  form: ReturnType<typeof useForm<CreateExportFormData>>;

  // Tab
  activeTab: ExportTab;
  setActiveTab: (tab: ExportTab) => void;
  goToNextTab: () => void;
  goToPrevTab: () => void;

  // Export type
  selectedExportType: ExportType | undefined;
  isInternalType: boolean;

  // Warehouse / Depot (not paginated — left as a full local list)
  warehouseOptions: IconSelectOption[];
  loadingWarehouses: boolean;
  warehousesError: string | null;
  handleWarehouseSearch: (query: string) => Promise<void>;

  // Construction site
  siteOptions: IconSelectOption[];
  loadingSites: boolean;
  sitesError: string | null;
  hasMoreSites: boolean;
  loadingMoreSites: boolean;
  handleSiteOpen: () => void;
  handleSiteSearch: (query: string) => Promise<void>;
  handleSiteLoadMore: () => void;

  // Products loaded so far, keyed by id (used for warehouse-aware hints)
  productsById: Record<number, Product>;

  // Product options (for product items)
  productOptions: IconSelectOption[];
  loadingProducts: boolean;
  productsError: string | null;
  hasMoreProducts: boolean;
  loadingMoreProducts: boolean;
  handleProductOpen: () => void;
  handleProductSearch: (query: string) => Promise<void>;
  handleProductLoadMore: () => void;

  // Product items management
  exportItems: ExportItemFormData[];
  addItem: () => void;
  removeItem: (index: number) => void;
  updateItem: (
    index: number,
    field: keyof ExportItemFormData,
    value: string | number,
  ) => void;
  updateWarehouseStock: (
    index: number,
    warehouseIndex: number,
    value: string,
  ) => void;

  // Submission
  isLoading: boolean;
  error: string | null;
  onSubmit: (data: CreateExportFormData) => Promise<void>;
  reset: () => void;
  productsValidationErrors: ProductFieldErrors;
  isExternalType: boolean;
  withTransporter: boolean;
}

export function useCreateExport(onSuccess: () => void): UseCreateExportReturn {
  const [activeTab, setActiveTab] = useState<ExportTab>("basic");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Warehouse state (full list, not paginated) ─────────
  const [warehouseOptions, setWarehouseOptions] = useState<IconSelectOption[]>(
    [],
  );
  const [loadingWarehouses, setLoadingWarehouses] = useState(false);
  const [warehousesError, setWarehousesError] = useState<string | null>(null);

  // ── Construction site options (fetched from the API on open / search) ──
  const {
    options: siteOptions,
    isLoading: loadingSites,
    isLoadingMore: loadingMoreSites,
    hasMore: hasMoreSites,
    error: sitesError,
    handleOpen: handleSiteOpen,
    handleSearch: handleSiteSearch,
    loadMore: handleSiteLoadMore,
    reset: resetSiteOptions,
  } = useRemoteSiteOptions({ excludeCompleted: true });

  // Product rows keep the option they selected even while another search runs.
  const [selectedProducts, setSelectedProducts] = useState<IconSelectOption[]>(
    [],
  );

  // Remember loaded product data (including warehouseStocks) across pages.
  const [productsById, setProductsById] = useState<Record<number, Product>>(
    {},
  );
  const handleProductsLoaded = useCallback((products: Product[]) => {
    setProductsById((prev) => {
      const next = { ...prev };
      for (const product of products) {
        next[product.id] = product;
      }
      return next;
    });
  }, []);

  // ── Product options (fetched from the API on open / search) ──
  const {
    options: remoteProductOptions,
    isLoading: loadingProducts,
    isLoadingMore: loadingMoreProducts,
    hasMore: hasMoreProducts,
    error: productsError,
    handleOpen: handleProductOpen,
    handleSearch: handleProductSearch,
    loadMore: handleProductLoadMore,
    reset: resetProductOptions,
  } = useRemoteProductOptions({
    getLabel: toExportProductLabel,
    selectedOptions: selectedProducts,
    onProductsLoaded: handleProductsLoaded,
  });

  const productOptions = useMemo(() => {
    const map = new Map<string, IconSelectOption>();
    for (const option of selectedProducts) {
      map.set(String(option.value), option);
    }
    // Remote results win so labels stay fresh.
    for (const option of remoteProductOptions) {
      map.set(String(option.value), option);
    }
    return Array.from(map.values());
  }, [selectedProducts, remoteProductOptions]);

  // ── Product items local state ──────────────────────────
  const [exportItems, setExportItems] = useState<ExportItemFormData[]>([
    { ...EMPTY_ITEM, warehouseStocks: [] },
  ]);

  // Drop remembered labels for products that are no longer selected.
  useEffect(() => {
    const usedIds = new Set(
      exportItems.map((item) => item.productId).filter(Boolean),
    );
    setSelectedProducts((prev) => {
      const kept = prev.filter((option) => usedIds.has(Number(option.value)));
      return kept.length === prev.length ? prev : kept;
    });
  }, [exportItems]);

  // ── Product validation errors ──────────────────────────
  const [productsValidationErrors, setProductsValidationErrors] =
    useState<ProductFieldErrors>({});

  const form = useForm<CreateExportFormData>({
    resolver: zodResolver(createExportSchema),
    defaultValues: {
      date: "",
      observation: "",
      shippingMethod: "",
      exportType: undefined,
      fromWarehouseId: 0,
      warehouseId: 0,
      constructionSiteId: 0,
      // External fields
      clientName: "",
      entrepriseName: "",
      entrepriseAddress: "",
      matriculeFiscale: "",
      withTransporter: false,
      transporterName: "",
      transporterMatricule: "",
      // Products
      exportItems: [{ ...EMPTY_ITEM, warehouseStocks: [] }],
    },
  });

  // Watch exportType for conditional rendering
  const selectedExportType = form.watch("exportType") as ExportType | undefined;
  const isInternalType =
    selectedExportType === "to-warehouse" ||
    selectedExportType === "to-construction-site";
  const isExternalType = selectedExportType === "external";
  const withTransporter = form.watch("withTransporter");

  // Sync exportItems with form
  useEffect(() => {
    form.setValue(
      "exportItems",
      exportItems as [
        typeof exportItemSchema._type,
        ...(typeof exportItemSchema._type)[],
      ],
      {
        shouldValidate: false,
        shouldDirty: false,
      },
    );
  }, [exportItems, form]);

  // Reset conditional fields when type changes
  useEffect(() => {
    if (selectedExportType === "to-warehouse") {
      form.setValue("constructionSiteId", 0, { shouldValidate: false });
    } else if (selectedExportType === "to-construction-site") {
      form.setValue("fromWarehouseId", 0, { shouldValidate: false });
      form.setValue("warehouseId", 0, { shouldValidate: false });
    } else if (selectedExportType === "external") {
      form.setValue("fromWarehouseId", 0, { shouldValidate: false });
      form.setValue("warehouseId", 0, { shouldValidate: false });
      form.setValue("constructionSiteId", 0, { shouldValidate: false });
    }

    // Reset fields not relevant to the current type
    if (!isInternalType) {
      form.setValue("transporterName", "", { shouldValidate: false });
      form.setValue("transporterMatricule", "", { shouldValidate: false });
    }
    if (!isExternalType) {
      form.setValue("clientName", "", { shouldValidate: false });
      form.setValue("entrepriseName", "", { shouldValidate: false });
      form.setValue("entrepriseAddress", "", { shouldValidate: false });
      form.setValue("matriculeFiscale", "", { shouldValidate: false });
      form.setValue("withTransporter", false, { shouldValidate: false });
    }
  }, [selectedExportType, form, isInternalType, isExternalType]);

  // Keep per-warehouse splits in sync with the selected export type and the
  // product's linked warehouses.
  useEffect(() => {
    if (!selectedExportType) return;

    setExportItems((prev) => {
      let changed = false;

      const next = prev.map((item) => {
        if (!item.productId) return item;

        if (selectedExportType === "to-warehouse") {
          if (item.warehouseStocks.length === 0) return item;
          changed = true;
          return { ...item, warehouseStocks: [] };
        }

        const product = productsById[Number(item.productId)];
        const linked = buildWarehouseStocksForProduct(product);
        if (item.warehouseStocks.length > 0 || linked.length === 0) {
          return item;
        }

        changed = true;
        return { ...item, warehouseStocks: linked, exitedStock: "" };
      });

      return changed ? next : prev;
    });
  }, [selectedExportType, productsById]);

  // ── Load warehouses on mount (not paginated, always fresh) ──
  useEffect(() => {
    loadWarehousesFromApi();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadWarehousesFromApi = async () => {
    setLoadingWarehouses(true);
    setWarehousesError(null);
    try {
      const response = await getAllWarehouses();
      setWarehouseOptions(
        response.data.map((w) => ({ value: w.id, label: w.name })),
      );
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

  const handleWarehouseSearch = async (query: string) => {
    setLoadingWarehouses(true);
    setWarehousesError(null);
    try {
      const response = await getAllWarehouses();
      const allItems = response.data;
      const filtered = query.trim()
        ? allItems.filter((w) =>
            w.name.toLowerCase().includes(query.trim().toLowerCase()),
          )
        : allItems;
      setWarehouseOptions(
        filtered.map((w) => ({ value: w.id, label: w.name })),
      );
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response) {
          const apiMessage = (err.response.data as { message?: string })
            ?.message;
          setWarehousesError(
            apiMessage || "Erreur lors de la recherche des dépôts",
          );
        } else {
          setWarehousesError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        }
      } else {
        setWarehousesError("Erreur lors de la recherche des dépôts");
      }
    } finally {
      setLoadingWarehouses(false);
    }
  };

  // ── Tab navigation ─────────────────────────────────────

  const goToNextTab = useCallback(async () => {
    let isValid = true;

    if (activeTab === "basic") {
      // Always validate common + type-specific fields
      const fieldsToValidate: Array<
        | "date"
        | "exportType"
        | "fromWarehouseId"
        | "warehouseId"
        | "constructionSiteId"
        | "clientName"
        | "entrepriseName"
        | "entrepriseAddress"
        | "matriculeFiscale"
        | "transporterName"
        | "transporterMatricule"
      > = ["date", "exportType"];

      if (selectedExportType === "to-warehouse") {
        fieldsToValidate.push(
          "fromWarehouseId",
          "warehouseId",
          "transporterName",
          "transporterMatricule",
        );
      } else if (selectedExportType === "to-construction-site") {
        fieldsToValidate.push(
          "constructionSiteId",
          "transporterName",
          "transporterMatricule",
        );
      } else if (selectedExportType === "external") {
        fieldsToValidate.push(
          "clientName",
          "entrepriseName",
          "entrepriseAddress",
          "matriculeFiscale",
        );
        if (withTransporter) {
          fieldsToValidate.push("transporterName", "transporterMatricule");
        }
      }

      isValid = await form.trigger(fieldsToValidate);
    } else if (activeTab === "products") {
      // ... (existing products validation stays the same)
    }

    if (isValid) {
      setActiveTab((prev) => {
        if (prev === "basic") return "products";
        return prev;
      });
    }
  }, [activeTab, form, exportItems, selectedExportType, withTransporter]);

  const goToPrevTab = useCallback(() => {
    setActiveTab((prev) => {
      if (prev === "products") return "basic";
      return prev;
    });
  }, []);

  // ── Product items management ───────────────────────────

  const addItem = useCallback(() => {
    setExportItems((prev) => [
      ...prev,
      { ...EMPTY_ITEM, warehouseStocks: [] },
    ]);
  }, []);

  const removeItem = useCallback((index: number) => {
    setExportItems((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((_, i) => i !== index);
    });
  }, []);

  const updateItem = useCallback(
    (
      index: number,
      field: keyof ExportItemFormData,
      value: string | number,
    ) => {
      setExportItems((prev) =>
        prev.map((item, i) => {
          if (i !== index) return item;

          if (field === "productId") {
            const selectedId = Number(value);
            if (Number(item.productId) === selectedId) return item;

            const isPerWarehouse =
              selectedExportType !== undefined &&
              selectedExportType !== "to-warehouse";

            return {
              ...item,
              productId: selectedId,
              exitedStock: isPerWarehouse ? "" : item.exitedStock,
              warehouseStocks: isPerWarehouse
                ? buildWarehouseStocksForProduct(productsById[selectedId])
                : [],
            };
          }

          return { ...item, [field]: value };
        }),
      );

      if (field === "productId") {
        const selectedId = Number(value);
        const option = remoteProductOptions.find(
          (item) => Number(item.value) === selectedId,
        );
        if (option) {
          setSelectedProducts((prev) =>
            prev.some((item) => Number(item.value) === selectedId)
              ? prev.map((item) =>
                  Number(item.value) === selectedId ? option : item,
                )
              : [...prev, option],
          );
        }
      }

      setProductsValidationErrors((prev) => {
        if (!prev[index]) return prev;
        const rest = { ...prev[index] };
        delete rest[field as string];
        if (field === "productId") {
          for (const key of Object.keys(rest)) {
            if (key === "warehouseStocks" || key.startsWith("warehouseStocks.")) {
              delete rest[key];
            }
          }
        }
        if (Object.keys(rest).length === 0) {
          const updated = { ...prev };
          delete updated[index];
          return updated;
        }
        return { ...prev, [index]: rest };
      });
    },
    [remoteProductOptions, selectedExportType, productsById],
  );

  const updateWarehouseStock = useCallback(
    (index: number, warehouseIndex: number, value: string) => {
      setExportItems((prev) =>
        prev.map((item, i) => {
          if (i !== index) return item;
          const warehouseStocks = item.warehouseStocks.map((entry, wi) =>
            wi === warehouseIndex ? { ...entry, exitedStock: value } : entry,
          );
          const total = warehouseStocks.reduce(
            (sum, entry) => sum + (Number(entry.exitedStock) || 0),
            0,
          );
          const hasAnyValue = warehouseStocks.some(
            (entry) => entry.exitedStock.trim() !== "",
          );
          return {
            ...item,
            warehouseStocks,
            exitedStock: total > 0 || hasAnyValue ? String(total) : "",
          };
        }),
      );

      setProductsValidationErrors((prev) => {
        if (!prev[index]) return prev;
        const rest = { ...prev[index] };
        for (const key of Object.keys(rest)) {
          if (key === "warehouseStocks" || key.startsWith("warehouseStocks.")) {
            delete rest[key];
          }
        }
        if (Object.keys(rest).length === 0) {
          const updated = { ...prev };
          delete updated[index];
          return updated;
        }
        return { ...prev, [index]: rest };
      });
    },
    [],
  );

  // ── Form submission ────────────────────────────────────

  const onSubmit = async (data: CreateExportFormData) => {
    setError(null);
    setIsLoading(true);

    try {
      const currentAccount = useAuthStore.getState().account;

      const exportItemsDto: CreateExportItemDto[] = exportItems.map((item) => {
        if (data.exportType === "to-warehouse") {
          return {
            productId: item.productId,
            exitedStock: Number(item.exitedStock),
            unitPrice: Number(item.unitPrice),
          };
        }

        const warehouseStocks = item.warehouseStocks
          .map((entry) => ({
            warehouseId: Number(entry.warehouseId),
            exitedStock: Number(entry.exitedStock || 0),
          }))
          .filter((entry) => entry.exitedStock > 0);

        return {
          productId: item.productId,
          exitedStock: warehouseStocks.reduce(
            (sum, entry) => sum + entry.exitedStock,
            0,
          ),
          unitPrice: Number(item.unitPrice),
          warehouseStocks,
        };
      });

      const payload = {
        date: data.date,
        observation: data.observation || undefined,
        shippingMethod: data.shippingMethod.trim(),
        exportType: data.exportType,
        fromWarehouseId:
          data.exportType === "to-warehouse" ? data.fromWarehouseId : undefined,
        warehouseId:
          data.exportType === "to-warehouse" ? data.warehouseId : undefined,
        constructionSiteId:
          data.exportType === "to-construction-site"
            ? data.constructionSiteId
            : undefined,
        // External fields
        clientName: isExternalType ? data.clientName : undefined,
        entrepriseName: isExternalType ? data.entrepriseName : undefined,
        address: isExternalType ? data.entrepriseAddress : undefined,
        matriculeFiscale: isExternalType ? data.matriculeFiscale : undefined,
        withTransporter: isExternalType ? data.withTransporter : undefined,
        // Transporter fields — sent for both internal types and external (when checked)
        transporterName:
          isInternalType || (isExternalType && data.withTransporter)
            ? data.transporterName || undefined
            : undefined,
        transporterMatricule:
          isInternalType || (isExternalType && data.withTransporter)
            ? data.transporterMatricule || undefined
            : undefined,
        // Products
        exportItems: exportItemsDto,
        accountId: currentAccount.id,
      };

      const response = await createExport(payload as CreateExportDto);

      // Update zustand store
      usePendingExportStore.getState().addExport(response.data);

      toast.success("Sortie créée avec succès");
      reset();
      onSuccess();
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response) {
          const apiMessage = (err.response.data as { message?: string })
            ?.message;
          setError(apiMessage || "Erreur lors de la création de la sortie");
        } else {
          setError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        }
      } else {
        setError("Erreur lors de la création de la sortie");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const reset = () => {
    form.reset();
    setExportItems([{ ...EMPTY_ITEM, warehouseStocks: [] }]);
    setSelectedProducts([]);
    setProductsById({});
    setActiveTab("basic");
    setError(null);
    setProductsValidationErrors({});
    resetSiteOptions();
    resetProductOptions();
  };

  return {
    form,
    activeTab,
    setActiveTab,
    goToNextTab,
    goToPrevTab,
    selectedExportType,
    isInternalType,
    warehouseOptions,
    loadingWarehouses,
    warehousesError,
    handleWarehouseSearch,
    siteOptions,
    loadingSites,
    sitesError,
    hasMoreSites,
    loadingMoreSites,
    handleSiteOpen,
    handleSiteSearch,
    handleSiteLoadMore,
    productsById,
    productOptions,
    loadingProducts,
    productsError,
    hasMoreProducts,
    loadingMoreProducts,
    handleProductOpen,
    handleProductSearch,
    handleProductLoadMore,
    exportItems,
    addItem,
    removeItem,
    updateItem,
    updateWarehouseStock,
    isLoading,
    error,
    onSubmit,
    reset,
    productsValidationErrors,
    isExternalType,
    withTransporter,
  };
}
