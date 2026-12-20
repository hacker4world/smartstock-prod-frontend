// /src/hooks/pending-imports/useCreateImport.ts
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useEffect, useCallback, useMemo } from "react";
import { IconSelectOption } from "@/components/reusables/CustomSelect";
import {
  createImportSchema,
  CreateImportFormData,
  ImportItemFormData,
  ImportWarehouseStockFormData,
  importItemSchema,
} from "@/models/form-validations/import.schema";
import axios from "axios";
import z from "zod";
import { CreateImportItemDto } from "@/models/import-export.dtos";
import { createImport } from "@/services/import-export.service";
import { usePendingImportStore } from "@/store/pendingImportStore";
import { useRemoteSupplierOptions } from "@/hooks/suppliers/useRemoteSupplierOptions";
import { useRemoteManufacturerOptions } from "@/hooks/manufacturers/useRemoteManufacturerOptions";
import { useRemoteProductOptions } from "@/hooks/articles/useRemoteProductOptions";
import type { Product } from "@/models/Product.model";
import { toast } from "sonner";
import { useAuthStore } from "@/store/authStore";

export type ImportTab = "basic" | "products" | "documents";

const EMPTY_ITEM: ImportItemFormData = {
  productId: 0,
  unitPrice: "",
  warehouseStocks: [],
};

type ProductFieldErrors = Record<number, Record<string, string>>;

/**
 * Validates the product rows and returns per-item, per-field error messages.
 * Shared by the section navigation and the submit handler so the same errors
 * are surfaced whichever action the user takes.
 */
function collectProductErrors(
  items: ImportItemFormData[],
): ProductFieldErrors {
  const result = z.array(importItemSchema).safeParse(items);
  if (result.success) return {};

  const fieldErrors: ProductFieldErrors = {};
  for (const issue of result.error.issues) {
    const path = issue.path;
    if (path.length < 2) continue;
    const itemIndex = Number(path[0]);
    const fieldName = path
      .slice(1)
      .map((segment) => String(segment))
      .join(".");
    if (!fieldErrors[itemIndex]) {
      fieldErrors[itemIndex] = {};
    }
    // Only set the first error per field (Zod may return multiple)
    if (!fieldErrors[itemIndex][fieldName]) {
      fieldErrors[itemIndex][fieldName] = issue.message;
    }
  }
  return fieldErrors;
}

interface UseCreateImportReturn {
  form: ReturnType<typeof useForm<CreateImportFormData>>;

  // Tab
  activeTab: ImportTab;
  setActiveTab: (tab: ImportTab) => void;
  goToNextTab: () => void;
  goToPrevTab: () => void;

  // Supplier
  supplierOptions: IconSelectOption[];
  loadingSuppliers: boolean;
  suppliersError: string | null;
  hasMoreSuppliers: boolean;
  loadingMoreSuppliers: boolean;
  handleSupplierOpen: () => void;
  handleSupplierSearch: (query: string) => Promise<void>;
  handleSupplierLoadMore: () => void;

  // Manufacturer
  manufacturerOptions: IconSelectOption[];
  loadingManufacturers: boolean;
  manufacturersError: string | null;
  hasMoreManufacturers: boolean;
  loadingMoreManufacturers: boolean;
  handleManufacturerOpen: () => void;
  handleManufacturerSearch: (query: string) => Promise<void>;
  handleManufacturerLoadMore: () => void;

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
  importItems: ImportItemFormData[];
  getWarehouseOptionsForProduct: (productId: number) => IconSelectOption[];
  addItem: () => void;
  removeItem: (index: number) => void;
  updateItem: (
    index: number,
    field: "productId" | "unitPrice",
    value: string | number,
  ) => void;
  updateWarehouseStock: (
    index: number,
    warehouseIndex: number,
    value: string,
  ) => void;

  // Files
  bonDeCommandeFile: File | null;
  bonDeLivraisonFile: File | null;
  setBonDeCommandeFile: (file: File | null) => void;
  setBonDeLivraisonFile: (file: File | null) => void;

  // Submission
  isLoading: boolean;
  error: string | null;
  onSubmit: (data: CreateImportFormData) => Promise<void>;
  /** Validates the product rows and surfaces their inline errors. */
  validateItems: () => boolean;
  reset: () => void;
  productsValidationErrors: ProductFieldErrors;
  documentsError: string | null;
}

export function useCreateImport(onSuccess: () => void): UseCreateImportReturn {
  const [activeTab, setActiveTab] = useState<ImportTab>("basic");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Select options (fetched from the API on open / search, never cached) ──
  const {
    options: supplierOptions,
    isLoading: loadingSuppliers,
    isLoadingMore: loadingMoreSuppliers,
    hasMore: hasMoreSuppliers,
    error: suppliersError,
    handleOpen: handleSupplierOpen,
    handleSearch: handleSupplierSearch,
    loadMore: handleSupplierLoadMore,
    reset: resetSupplierOptions,
  } = useRemoteSupplierOptions();

  const {
    options: manufacturerOptions,
    isLoading: loadingManufacturers,
    isLoadingMore: loadingMoreManufacturers,
    hasMore: hasMoreManufacturers,
    error: manufacturersError,
    handleOpen: handleManufacturerOpen,
    handleSearch: handleManufacturerSearch,
    loadMore: handleManufacturerLoadMore,
    reset: resetManufacturerOptions,
  } = useRemoteManufacturerOptions();

  // Product rows keep the option they selected even while another search runs.
  const [selectedProducts, setSelectedProducts] = useState<IconSelectOption[]>(
    [],
  );
  // Full product data (including linked warehouses) indexed by product id.
  const [productDetails, setProductDetails] = useState<
    Record<number, Product>
  >({});

  const handleProductsLoaded = useCallback((products: Product[]) => {
    if (products.length === 0) return;
    setProductDetails((prev) => {
      const next = { ...prev };
      for (const product of products) {
        next[Number(product.id)] = product;
      }
      return next;
    });
  }, []);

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
    selectedOptions: selectedProducts,
    onProductsLoaded: handleProductsLoaded,
  });

  const getWarehouseOptionsForProduct = useCallback(
    (productId: number): IconSelectOption[] => {
      const product = productDetails[Number(productId)];
      if (!product) return [];
      return (product.warehouseStocks ?? [])
        .map((entry) => {
          const warehouseId = Number(
            entry.warehouseId ?? entry.warehouse?.id ?? 0,
          );
          const label = entry.warehouse?.name || `Dépôt #${warehouseId}`;
          return {
            value: warehouseId,
            label,
            description: `Stock actuel : ${Number(entry.stock ?? 0)}`,
          };
        })
        .filter((option) => option.value > 0);
    },
    [productDetails],
  );

  const buildWarehouseStocks = useCallback(
    (productId: number): ImportWarehouseStockFormData[] => {
      const seen = new Set<number>();
      const stocks: ImportWarehouseStockFormData[] = [];
      for (const option of getWarehouseOptionsForProduct(productId)) {
        const warehouseId = Number(option.value);
        if (seen.has(warehouseId)) continue;
        seen.add(warehouseId);
        stocks.push({ warehouseId, enteredStock: "" });
      }
      return stocks;
    },
    [getWarehouseOptionsForProduct],
  );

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

  // ── Product items local state ───────────────────────────
  const [importItems, setImportItems] = useState<ImportItemFormData[]>([
    { ...EMPTY_ITEM },
  ]);

  // Drop remembered labels for products that are no longer selected.
  useEffect(() => {
    const usedIds = new Set(
      importItems.map((item) => item.productId).filter(Boolean),
    );
    setSelectedProducts((prev) => {
      const kept = prev.filter((option) => usedIds.has(Number(option.value)));
      return kept.length === prev.length ? prev : kept;
    });
  }, [importItems]);

  // ── Files state ─────────────────────────────────────────
  const [bonDeCommandeFile, setBonDeCommandeFile] = useState<File | null>(null);
  const [bonDeLivraisonFile, setBonDeLivraisonFile] = useState<File | null>(
    null,
  );

  // Add this after the other state declarations
  const [productsValidationError, setProductsValidationError] = useState<
    string | null
  >(null);

  const [productsValidationErrors, setProductsValidationErrors] =
    useState<ProductFieldErrors>({});

  const [documentsError, setDocumentsError] = useState<string | null>(null);

  // Clear the document error as soon as both required files are provided.
  useEffect(() => {
    if (!bonDeCommandeFile || !bonDeLivraisonFile) return;
    if (documentsError) {
      setDocumentsError(null);
      setError((current) => (current === documentsError ? null : current));
    }
  }, [bonDeCommandeFile, bonDeLivraisonFile, documentsError]);

  const form = useForm<CreateImportFormData>({
    resolver: zodResolver(createImportSchema),
    defaultValues: {
      date: "",
      observation: "",
      supplierId: 0,
      manufacturerId: 0,
      importItems: [{ ...EMPTY_ITEM }],
    },
  });

  useEffect(() => {
    form.setValue("importItems", importItems, {
      shouldValidate: false,
      shouldDirty: false,
    });
  }, [importItems, form]);

  // ── Tab navigation ──────────────────────────────────────
  const validateItems = useCallback(() => {
    const fieldErrors = collectProductErrors(importItems);
    setProductsValidationErrors(fieldErrors);
    return Object.keys(fieldErrors).length === 0;
  }, [importItems]);

  const goToNextTab = useCallback(async () => {
    let isValid = true;

    if (activeTab === "basic") {
      isValid = await form.trigger(["date", "supplierId", "manufacturerId"]);
    } else if (activeTab === "products") {
      isValid = validateItems();
    }

    if (isValid) {
      setActiveTab((prev) => {
        if (prev === "basic") return "products";
        if (prev === "products") return "documents";
        return prev;
      });
    }
  }, [activeTab, form, validateItems]);

  const goToPrevTab = useCallback(() => {
    setActiveTab((prev) => {
      if (prev === "documents") return "products";
      if (prev === "products") return "basic";
      return prev;
    });
  }, []);

  // ── Product items management ────────────────────────────
  const addItem = useCallback(() => {
    setImportItems((prev) => [...prev, { ...EMPTY_ITEM }]);
  }, []);

  const removeItem = useCallback((index: number) => {
    setImportItems((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((_, i) => i !== index);
    });
  }, []);

  const clearItemValidationErrors = useCallback(
    (index: number, field: string) => {
      setProductsValidationErrors((prev) => {
        if (!prev[index]) return prev;
        const rest = { ...prev[index] };
        delete rest[field];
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
    [],
  );

  const updateItem = useCallback(
    (
      index: number,
      field: "productId" | "unitPrice",
      value: string | number,
    ) => {
      setImportItems((prev) =>
        prev.map((item, i) => {
          if (i !== index) return item;
          if (field === "productId") {
            const selectedId = Number(value);
            if (Number(item.productId) === selectedId) return item;
            return {
              ...item,
              productId: selectedId,
              warehouseStocks: buildWarehouseStocks(selectedId),
            };
          }
          return { ...item, unitPrice: String(value) };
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

      clearItemValidationErrors(index, field);
    },
    [remoteProductOptions, buildWarehouseStocks, clearItemValidationErrors],
  );

  const updateWarehouseStock = useCallback(
    (index: number, warehouseIndex: number, value: string) => {
      setImportItems((prev) =>
        prev.map((item, i) => {
          if (i !== index) return item;
          return {
            ...item,
            warehouseStocks: item.warehouseStocks.map((entry, wi) =>
              wi === warehouseIndex
                ? { ...entry, enteredStock: value }
                : entry,
            ),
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

  // ── Form submission (placeholder) ───────────────────────
  const onSubmit = async (data: CreateImportFormData) => {
    setError(null);
    setDocumentsError(null);

    // Validate the product rows first: they are not bound to a FormField, so
    // their errors would otherwise be invisible.
    if (!validateItems()) {
      setError(
        "Veuillez compléter les informations des produits avant de créer l'entrée.",
      );
      return;
    }

    // Both documents (bon de commande AND bon de livraison) are mandatory.
    const missingDocuments: string[] = [];
    if (!bonDeCommandeFile) missingDocuments.push("bon de commande");
    if (!bonDeLivraisonFile) missingDocuments.push("bon de livraison");
    if (missingDocuments.length > 0) {
      const message = `Veuillez joindre ${
        missingDocuments.length > 1
          ? "les documents suivants"
          : "le document suivant"
      } : ${missingDocuments.join(" et ")}.`;
      setDocumentsError(message);
      setError(message);
      return;
    }

    setIsLoading(true);

    try {
      const currentAccount = useAuthStore.getState().account;

      // Convert form items to DTO format (strings → numbers)
      const importItemsDto: CreateImportItemDto[] = importItems.map((item) => ({
        productId: item.productId,
        unitPrice: Number(item.unitPrice),
        warehouseStocks: item.warehouseStocks
          .map((entry) => ({
            warehouseId: Number(entry.warehouseId),
            enteredStock: Number(entry.enteredStock || 0),
          }))
          .filter((entry) => entry.enteredStock > 0),
      }));

      const payload = {
        date: data.date,
        observation: data.observation || undefined,
        supplierId: data.supplierId,
        manufacturerId: data.manufacturerId,
        importItems: importItemsDto,
        accountId: currentAccount.id,
      };

      const files = {
        ...(bonDeCommandeFile ? { bonDeCommande: bonDeCommandeFile } : {}),
        ...(bonDeLivraisonFile ? { bonDeLivraison: bonDeLivraisonFile } : {}),
      };

      const response = await createImport(
        payload,

        Object.keys(files).length > 0 ? files : undefined,
      );

      // Update zustand store with the newly created import
      usePendingImportStore.getState().addImport(response.data);

      toast.success("Entrée créée avec succès");
      reset();
      onSuccess();
    } catch (err: unknown) {
      console.log(err);

      if (axios.isAxiosError(err)) {
        if (err.response) {
          const apiMessage = (err.response.data as { message?: string })
            ?.message;
          setError(apiMessage || "Erreur lors de la création de l'entrée");
        } else {
          setError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        }
      } else {
        setError("Erreur lors de la création de l'entrée");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const reset = () => {
    form.reset();
    setImportItems([{ ...EMPTY_ITEM }]);
    setSelectedProducts([]);
    setProductDetails({});
    setBonDeCommandeFile(null);
    setBonDeLivraisonFile(null);
    setActiveTab("basic");
    setError(null);
    setProductsValidationError(null);

    setProductsValidationErrors({});
    setDocumentsError(null);
    resetSupplierOptions();
    resetManufacturerOptions();
    resetProductOptions();
  };

  return {
    form,
    activeTab,
    setActiveTab,
    goToNextTab,
    goToPrevTab,
    supplierOptions,
    loadingSuppliers,
    suppliersError,
    hasMoreSuppliers,
    loadingMoreSuppliers,
    handleSupplierOpen,
    handleSupplierSearch,
    handleSupplierLoadMore,
    manufacturerOptions,
    loadingManufacturers,
    manufacturersError,
    hasMoreManufacturers,
    loadingMoreManufacturers,
    handleManufacturerOpen,
    handleManufacturerSearch,
    handleManufacturerLoadMore,
    productOptions,
    loadingProducts,
    productsError,
    hasMoreProducts,
    loadingMoreProducts,
    handleProductOpen,
    handleProductSearch,
    handleProductLoadMore,
    importItems,
    getWarehouseOptionsForProduct,
    addItem,
    removeItem,
    updateItem,
    updateWarehouseStock,
    bonDeCommandeFile,
    bonDeLivraisonFile,
    setBonDeCommandeFile,
    setBonDeLivraisonFile,
    isLoading,
    productsValidationErrors,
    error,
    onSubmit,
    validateItems,
    reset,
    documentsError,
  };
}
