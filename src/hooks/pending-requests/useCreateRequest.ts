import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useEffect, useCallback, useMemo } from "react";
import { IconSelectOption } from "@/components/reusables/CustomSelect";
import { useRemoteSiteOptions } from "@/hooks/sites/useRemoteSiteOptions";
import { useRemoteProductOptions } from "@/hooks/articles/useRemoteProductOptions";
import {
  createRequestSchema,
  CreateRequestFormData,
  RequestItemFormData,
  requestItemSchema,
} from "@/models/form-validations/request.schema";
import axios from "axios";
import z from "zod";
import { CreateRequestItemDto } from "@/models/request.model";
import { createRequest } from "@/services/request.service";
import { usePendingRequestStore } from "@/store/pendingRequestsStore";
import { toast } from "sonner";
import { useAuthStore } from "@/store/authStore";

export type RequestTab = "basic" | "products";

const EMPTY_ITEM: RequestItemFormData = {
  productId: 0,
  requestedStock: "",
};

const todayISO = () => new Date().toISOString().slice(0, 10);

type ProductFieldErrors = Record<number, Record<string, string>>;

interface UseCreateRequestReturn {
  form: ReturnType<typeof useForm<CreateRequestFormData>>;

  // Tab
  activeTab: RequestTab;
  setActiveTab: (tab: RequestTab) => void;
  goToNextTab: () => void;
  goToPrevTab: () => void;

  // Construction site
  siteOptions: IconSelectOption[];
  loadingSites: boolean;
  sitesError: string | null;
  hasMoreSites: boolean;
  loadingMoreSites: boolean;
  handleSiteOpen: () => void;
  handleSiteSearch: (query: string) => Promise<void>;
  handleSiteLoadMore: () => void;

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
  requestItems: RequestItemFormData[];
  addItem: () => void;
  removeItem: (index: number) => void;
  updateItem: (
    index: number,
    field: keyof RequestItemFormData,
    value: string | number,
  ) => void;

  // Submission
  isLoading: boolean;
  error: string | null;
  onSubmit: (data: CreateRequestFormData) => Promise<void>;
  reset: () => void;
  productsValidationErrors: ProductFieldErrors;
}

export function useCreateRequest(onSuccess: () => void): UseCreateRequestReturn {
  const [activeTab, setActiveTab] = useState<RequestTab>("basic");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
  } = useRemoteProductOptions({ selectedOptions: selectedProducts });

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
  const [requestItems, setRequestItems] = useState<RequestItemFormData[]>([
    { ...EMPTY_ITEM },
  ]);

  // Drop remembered labels for products that are no longer selected.
  useEffect(() => {
    const usedIds = new Set(
      requestItems.map((item) => item.productId).filter(Boolean),
    );
    setSelectedProducts((prev) => {
      const kept = prev.filter((option) => usedIds.has(Number(option.value)));
      return kept.length === prev.length ? prev : kept;
    });
  }, [requestItems]);

  // ── Product validation errors ──────────────────────────
  const [productsValidationErrors, setProductsValidationErrors] =
    useState<ProductFieldErrors>({});

  const form = useForm<CreateRequestFormData>({
    resolver: zodResolver(createRequestSchema),
    defaultValues: {
      date: todayISO(),
      observation: "",
      constructionSiteId: 0,
      requestItems: [{ ...EMPTY_ITEM }],
    },
  });

  // Sync requestItems with form
  useEffect(() => {
    form.setValue(
      "requestItems",
      requestItems as [
        typeof requestItemSchema._type,
        ...(typeof requestItemSchema._type)[],
      ],
      {
        shouldValidate: false,
        shouldDirty: false,
      },
    );
  }, [requestItems, form]);

  // ── Tab navigation ─────────────────────────────────────
  const goToNextTab = useCallback(async () => {
    let isValid = true;

    if (activeTab === "basic") {
      isValid = await form.trigger(["date", "constructionSiteId"]);
    } else if (activeTab === "products") {
      const result = z.array(requestItemSchema).safeParse(requestItems);
      if (!result.success) {
        isValid = false;
        const fieldErrors: ProductFieldErrors = {};
        for (const issue of result.error.issues) {
          const path = issue.path;
          if (path.length >= 2) {
            const itemIndex = path[0] as number;
            const fieldName = path[1] as string;
            if (!fieldErrors[itemIndex]) {
              fieldErrors[itemIndex] = {};
            }
            if (!fieldErrors[itemIndex][fieldName]) {
              fieldErrors[itemIndex][fieldName] = issue.message;
            }
          }
        }
        setProductsValidationErrors(fieldErrors);
      } else {
        setProductsValidationErrors({});
      }
    }

    if (isValid) {
      setActiveTab((prev) => {
        if (prev === "basic") return "products";
        return prev;
      });
    }
  }, [activeTab, form, requestItems]);

  const goToPrevTab = useCallback(() => {
    setActiveTab((prev) => {
      if (prev === "products") return "basic";
      return prev;
    });
  }, []);

  // ── Product items management ───────────────────────────
  const addItem = useCallback(() => {
    setRequestItems((prev) => [...prev, { ...EMPTY_ITEM }]);
  }, []);

  const removeItem = useCallback((index: number) => {
    setRequestItems((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((_, i) => i !== index);
    });
  }, []);

  const updateItem = useCallback(
    (
      index: number,
      field: keyof RequestItemFormData,
      value: string | number,
    ) => {
      setRequestItems((prev) =>
        prev.map((item, i) =>
          i === index ? { ...item, [field]: value } : item,
        ),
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
        const { [field]: _, ...rest } = prev[index];
        if (Object.keys(rest).length === 0) {
          const updated = { ...prev };
          delete updated[index];
          return updated;
        }
        return { ...prev, [index]: rest };
      });
    },
    [remoteProductOptions],
  );

  // ── Form submission ────────────────────────────────────
  const onSubmit = async (data: CreateRequestFormData) => {
    setError(null);

    const result = z.array(requestItemSchema).safeParse(requestItems);
    if (!result.success) {
      const fieldErrors: ProductFieldErrors = {};
      for (const issue of result.error.issues) {
        const path = issue.path;
        if (path.length >= 2) {
          const itemIndex = path[0] as number;
          const fieldName = path[1] as string;
          if (!fieldErrors[itemIndex]) {
            fieldErrors[itemIndex] = {};
          }
          if (!fieldErrors[itemIndex][fieldName]) {
            fieldErrors[itemIndex][fieldName] = issue.message;
          }
        }
      }
      setProductsValidationErrors(fieldErrors);
      setActiveTab("products");
      return;
    }
    setProductsValidationErrors({});

    setIsLoading(true);

    try {
      const currentAccount = useAuthStore.getState().account;

      const requestItemsDto: CreateRequestItemDto[] = requestItems.map(
        (item) => ({
          productId: item.productId,
          requestedStock: Number(item.requestedStock),
        }),
      );

      const payload = {
        date: data.date,
        observation: data.observation || undefined,
        constructionSiteId: data.constructionSiteId,
        requestItems: requestItemsDto,
        accountId: currentAccount.id,
      };

      const response = await createRequest(payload);

      // Update zustand store with the newly created request
      usePendingRequestStore.getState().addRequest(response.data);

      toast.success("Demande créée avec succès");
      reset();
      onSuccess();
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response) {
          const apiMessage = (err.response.data as { message?: string })
            ?.message;
          setError(apiMessage || "Erreur lors de la création de la demande");
        } else {
          setError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        }
      } else {
        setError("Erreur lors de la création de la demande");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const reset = () => {
    form.reset();
    setRequestItems([{ ...EMPTY_ITEM }]);
    setSelectedProducts([]);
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
    siteOptions,
    loadingSites,
    sitesError,
    hasMoreSites,
    loadingMoreSites,
    handleSiteOpen,
    handleSiteSearch,
    handleSiteLoadMore,
    productOptions,
    loadingProducts,
    productsError,
    hasMoreProducts,
    loadingMoreProducts,
    handleProductOpen,
    handleProductSearch,
    handleProductLoadMore,
    requestItems,
    addItem,
    removeItem,
    updateItem,
    isLoading,
    error,
    onSubmit,
    reset,
    productsValidationErrors,
  };
}
