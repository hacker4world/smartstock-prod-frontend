import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useEffect, useCallback, useMemo } from "react";
import { IconSelectOption } from "@/components/reusables/CustomSelect";
import { useRemoteProductOptions } from "@/hooks/articles/useRemoteProductOptions";
import {
  createPurchaseRequestSchema,
  CreatePurchaseRequestFormData,
  PurchaseRequestItemFormData,
  purchaseRequestItemSchema,
} from "@/models/form-validations/purchaseRequest.schema";
import axios from "axios";
import { z } from "zod";
import { CreatePurchaseRequestItemDto } from "@/models/purchaseRequest.model";
import { createPurchaseRequest } from "@/services/purchaseRequest.service";
import { usePendingPurchaseRequestStore } from "@/store/purchaseRequestsStore";
import { toast } from "sonner";

const EMPTY_ITEM: PurchaseRequestItemFormData = {
  productId: 0,
  desiredStock: "",
};

const todayISO = () => new Date().toISOString().slice(0, 10);

type ProductFieldErrors = Record<number, Record<string, string>>;

interface UseCreatePurchaseRequestReturn {
  form: ReturnType<typeof useForm<CreatePurchaseRequestFormData>>;
  productOptions: IconSelectOption[];
  loadingProducts: boolean;
  productsError: string | null;
  hasMoreProducts: boolean;
  loadingMoreProducts: boolean;
  handleProductOpen: () => void;
  handleProductSearch: (query: string) => Promise<void>;
  handleProductLoadMore: () => void;
  purchaseRequestItems: PurchaseRequestItemFormData[];
  addItem: () => void;
  removeItem: (index: number) => void;
  updateItem: (
    index: number,
    field: keyof PurchaseRequestItemFormData,
    value: string | number,
  ) => void;
  isLoading: boolean;
  error: string | null;
  onSubmit: (data: CreatePurchaseRequestFormData) => Promise<void>;
  reset: () => void;
  productsValidationErrors: ProductFieldErrors;
}

export function useCreatePurchaseRequest(
  onSuccess: () => void,
): UseCreatePurchaseRequestReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedProducts, setSelectedProducts] = useState<IconSelectOption[]>(
    [],
  );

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
    for (const option of remoteProductOptions) {
      map.set(String(option.value), option);
    }
    return Array.from(map.values());
  }, [selectedProducts, remoteProductOptions]);

  const [purchaseRequestItems, setPurchaseRequestItems] = useState<
    PurchaseRequestItemFormData[]
  >([{ ...EMPTY_ITEM }]);

  useEffect(() => {
    const usedIds = new Set(
      purchaseRequestItems.map((item) => item.productId).filter(Boolean),
    );
    setSelectedProducts((prev) => {
      const kept = prev.filter((option) => usedIds.has(Number(option.value)));
      return kept.length === prev.length ? prev : kept;
    });
  }, [purchaseRequestItems]);

  const [productsValidationErrors, setProductsValidationErrors] =
    useState<ProductFieldErrors>({});

  const form = useForm<CreatePurchaseRequestFormData>({
    resolver: zodResolver(createPurchaseRequestSchema),
    defaultValues: {
      date: todayISO(),
      observation: "",
      purchaseRequestItems: [{ ...EMPTY_ITEM }],
    },
  });

  useEffect(() => {
    form.setValue(
      "purchaseRequestItems",
      purchaseRequestItems as [
        typeof purchaseRequestItemSchema._type,
        ...(typeof purchaseRequestItemSchema._type)[],
      ],
      { shouldValidate: false, shouldDirty: false },
    );
  }, [purchaseRequestItems, form]);

  const addItem = useCallback(() => {
    setPurchaseRequestItems((prev) => [...prev, { ...EMPTY_ITEM }]);
  }, []);

  const removeItem = useCallback((index: number) => {
    setPurchaseRequestItems((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((_, i) => i !== index);
    });
  }, []);

  const updateItem = useCallback(
    (
      index: number,
      field: keyof PurchaseRequestItemFormData,
      value: string | number,
    ) => {
      setPurchaseRequestItems((prev) =>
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

  const reset = () => {
    form.reset();
    setPurchaseRequestItems([{ ...EMPTY_ITEM }]);
    setSelectedProducts([]);
    setError(null);
    setProductsValidationErrors({});
    resetProductOptions();
  };

  const onSubmit = async (data: CreatePurchaseRequestFormData) => {
    setError(null);

    const result = z.array(purchaseRequestItemSchema).safeParse(
      purchaseRequestItems,
    );
    if (!result.success) {
      const fieldErrors: ProductFieldErrors = {};
      for (const issue of result.error.issues) {
        const path = issue.path;
        if (path.length >= 2) {
          const itemIndex = path[0] as number;
          const fieldName = path[1] as string;
          if (!fieldErrors[itemIndex]) fieldErrors[itemIndex] = {};
          if (!fieldErrors[itemIndex][fieldName])
            fieldErrors[itemIndex][fieldName] = issue.message;
        }
      }
      setProductsValidationErrors(fieldErrors);
      return;
    }
    setProductsValidationErrors({});

    setIsLoading(true);
    try {
      const itemsDto: CreatePurchaseRequestItemDto[] = purchaseRequestItems.map(
        (item) => ({
          productId: Number(item.productId),
          desiredStock: Number(item.desiredStock),
        }),
      );

      const response = await createPurchaseRequest({
        date: data.date,
        observation: data.observation || undefined,
        purchaseRequestItems: itemsDto,
      });

      usePendingPurchaseRequestStore.getState().addRequest(response.data);
      toast.success("Demande d’achat créée avec succès");
      reset();
      onSuccess();
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response) {
          const apiMessage = (err.response.data as { message?: string })
            ?.message;
          setError(
            apiMessage || "Erreur lors de la création de la demande d’achat",
          );
        } else {
          setError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        }
      } else {
        setError("Erreur lors de la création de la demande d’achat");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return {
    form,
    productOptions,
    loadingProducts,
    productsError,
    hasMoreProducts,
    loadingMoreProducts,
    handleProductOpen,
    handleProductSearch,
    handleProductLoadMore,
    purchaseRequestItems,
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
