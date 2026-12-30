import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { format, parseISO, subDays } from "date-fns";
import { fr } from "date-fns/locale";
import { toast } from "sonner";
import type { IconSelectOption } from "@/components/reusables/CustomSelect";
import { useRemoteProductOptions } from "@/hooks/articles/useRemoteProductOptions";
import type { Product } from "@/models/Product.model";
import type { SiteModel } from "@/models/Site.model";
import {
  createExportSchema,
  type ExportItemFormData,
  type ExportWarehouseStockFormData,
} from "@/models/form-validations/export.schema";
import {
  createRequestSchema,
  type RequestItemFormData,
} from "@/models/form-validations/request.schema";
import {
  createReturnSchema,
  type ReturnItemFormData,
} from "@/models/form-validations/return.schema";
import { RETURN_REASONS } from "@/models/return.model";
import type { CreateExportItemDto } from "@/models/export.model";
import type {
  CreateHistoryExportDto,
  SiteActionType,
} from "@/models/siteAction.model";
import { getAllWarehouses } from "@/services/warehouse.service";
import { createExportHistoryAction } from "@/services/export.service";
import { createRequestHistoryAction } from "@/services/request.service";
import { createReturnHistoryAction } from "@/services/return.service";
import { useConfirmedExportStore } from "@/store/confirmedExportsStore";
import { useConfirmedRequestStore } from "@/store/confirmedRequestsStore";
import { useConfirmedReturnStore } from "@/store/confirmedReturnsStore";

const EMPTY_EXPORT_ITEM: ExportItemFormData = {
  productId: 0,
  exitedStock: "",
  unitPrice: "",
  warehouseStocks: [],
};

const EMPTY_REQUEST_ITEM: RequestItemFormData = {
  productId: 0,
  requestedStock: "",
};

export type ReturnActionItem = ReturnItemFormData & {
  restock: boolean;
};

const EMPTY_RETURN_ITEM: ReturnActionItem = {
  productId: 0,
  returnedStock: "",
  reason: "",
  customReason: "",
  restock: true,
};

function toProductLabel(product: Product): string {
  return `${product.name} (stock: ${Math.trunc(Number(product.stock))})`;
}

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

function parseSiteCompletionDate(site: SiteModel | null): Date | null {
  if (!site) return null;
  const raw = site.completedAt ?? site.updatedAt;
  if (!raw) return null;
  const parsed = parseISO(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Latest allowed action date (the day before the site completion date). */
export function getSiteActionMaxDate(site: SiteModel | null): string | undefined {
  const completed = parseSiteCompletionDate(site);
  if (!completed) return undefined;
  return format(subDays(completed, 1), "yyyy-MM-dd");
}

export function getSiteCompletionDateLabel(
  site: SiteModel | null,
): string {
  const completed = parseSiteCompletionDate(site);
  if (!completed) return "";
  return format(completed, "dd MMMM yyyy", { locale: fr });
}

function extractApiError(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    if (err.response) {
      const data = err.response.data as { message?: string | string[] };
      if (Array.isArray(data?.message)) {
        return data.message.join(", ");
      }
      return data?.message || fallback;
    }
    return "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.";
  }
  return err instanceof Error ? err.message : fallback;
}

function appendZodIssues(
  errors: Record<string, string>,
  issues: Array<{ path: Array<string | number>; message: string }>,
) {
  for (const issue of issues) {
    const key = issue.path.join(".");
    if (key && !errors[key]) {
      errors[key] = issue.message;
    }
  }
}

export function useAddSiteAction(
  site: SiteModel | null,
  onSuccess: (actionType: SiteActionType) => void,
) {
  const [actionType, setActionTypeState] = useState<SiteActionType>("export");
  const [date, setDate] = useState("");
  const [observation, setObservation] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // ── Export state ─────────────────────────────────────────
  const [shippingMethod, setShippingMethod] = useState("");
  const [exportTransporterName, setExportTransporterName] = useState("");
  const [exportTransporterMatricule, setExportTransporterMatricule] =
    useState("");
  const [exportItems, setExportItems] = useState<ExportItemFormData[]>([
    { ...EMPTY_EXPORT_ITEM, warehouseStocks: [] },
  ]);

  // ── Request state ────────────────────────────────────────
  const [requestItems, setRequestItems] = useState<RequestItemFormData[]>([
    { ...EMPTY_REQUEST_ITEM },
  ]);

  // ── Return state ─────────────────────────────────────────
  const [returnTransporterName, setReturnTransporterName] = useState("");
  const [returnTransporterMatricule, setReturnTransporterMatricule] =
    useState("");
  const [returnItems, setReturnItems] = useState<ReturnActionItem[]>([
    { ...EMPTY_RETURN_ITEM },
  ]);

  // ── Warehouse names (for the per-warehouse stock split UI) ──
  const [warehouseNames, setWarehouseNames] = useState<Record<number, string>>(
    {},
  );

  useEffect(() => {
    let active = true;
    getAllWarehouses()
      .then((response) => {
        if (!active) return;
        const names: Record<number, string> = {};
        for (const warehouse of response.data ?? []) {
          names[Number(warehouse.id)] = warehouse.name;
        }
        setWarehouseNames(names);
      })
      .catch(() => {
        // Names are only cosmetic; fall back to "Dépôt #id" in the UI.
      });
    return () => {
      active = false;
    };
  }, []);

  // ── Product options shared by all three action types ──────
  const [selectedProducts, setSelectedProducts] = useState<IconSelectOption[]>(
    [],
  );
  const [productsById, setProductsById] = useState<Record<number, Product>>({});

  const handleProductsLoaded = useCallback((products: Product[]) => {
    setProductsById((prev) => {
      const next = { ...prev };
      for (const product of products) {
        next[product.id] = product;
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
  } = useRemoteProductOptions({
    getLabel: toProductLabel,
    selectedOptions: selectedProducts,
    onProductsLoaded: handleProductsLoaded,
  });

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

  const rememberSelectedProduct = useCallback(
    (productId: number) => {
      const option = remoteProductOptions.find(
        (item) => Number(item.value) === productId,
      );
      if (!option) return;
      setSelectedProducts((prev) =>
        prev.some((item) => Number(item.value) === productId)
          ? prev.map((item) =>
              Number(item.value) === productId ? option : item,
            )
          : [...prev, option],
      );
    },
    [remoteProductOptions],
  );

  const completionDateLabel = useMemo(
    () => getSiteCompletionDateLabel(site),
    [site],
  );
  const maxDate = useMemo(() => getSiteActionMaxDate(site), [site]);

  const setActionType = useCallback((type: SiteActionType) => {
    setActionTypeState(type);
    setFieldErrors({});
    setError(null);
  }, []);

  const clearFieldErrors = useCallback((keys: string[]) => {
    setFieldErrors((prev) => {
      if (keys.length === 0) return prev;
      let changed = false;
      const next = { ...prev };
      for (const key of keys) {
        if (key in next) {
          delete next[key];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, []);

  // ── Export handlers ──────────────────────────────────────
  const addExportItem = useCallback(() => {
    setExportItems((prev) => [
      ...prev,
      { ...EMPTY_EXPORT_ITEM, warehouseStocks: [] },
    ]);
  }, []);

  const removeExportItem = useCallback((index: number) => {
    setExportItems((prev) =>
      prev.length <= 1 ? prev : prev.filter((_, i) => i !== index),
    );
    setFieldErrors((prev) => {
      const next: Record<string, string> = {};
      for (const [key, value] of Object.entries(prev)) {
        if (key.startsWith(`exportItems.${index}.`)) continue;
        const match = key.match(/^exportItems\.(\d+)\.(.+)$/);
        if (match) {
          const itemIndex = Number(match[1]);
          if (itemIndex > index) {
            next[`exportItems.${itemIndex - 1}.${match[2]}`] = value;
            continue;
          }
        }
        next[key] = value;
      }
      return next;
    });
  }, []);

  const updateExportItem = useCallback(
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
            return {
              ...item,
              productId: selectedId,
              exitedStock: "",
              warehouseStocks: buildWarehouseStocksForProduct(
                productsById[selectedId],
              ),
            };
          }
          return { ...item, [field]: value };
        }),
      );

      if (field === "productId") {
        rememberSelectedProduct(Number(value));
      }

      clearFieldErrors([
        `exportItems.${index}.${field}`,
        `exportItems.${index}.exitedStock`,
        `exportItems.${index}.warehouseStocks`,
      ]);
    },
    [productsById, rememberSelectedProduct, clearFieldErrors],
  );

  const updateExportWarehouseStock = useCallback(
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
      clearFieldErrors([
        `exportItems.${index}.warehouseStocks`,
        `exportItems.${index}.exitedStock`,
      ]);
    },
    [clearFieldErrors],
  );

  // ── Request handlers ─────────────────────────────────────
  const addRequestItem = useCallback(() => {
    setRequestItems((prev) => [...prev, { ...EMPTY_REQUEST_ITEM }]);
  }, []);

  const removeRequestItem = useCallback((index: number) => {
    setRequestItems((prev) =>
      prev.length <= 1 ? prev : prev.filter((_, i) => i !== index),
    );
    setFieldErrors((prev) => {
      const next: Record<string, string> = {};
      for (const [key, value] of Object.entries(prev)) {
        if (key.startsWith(`requestItems.${index}.`)) continue;
        const match = key.match(/^requestItems\.(\d+)\.(.+)$/);
        if (match) {
          const itemIndex = Number(match[1]);
          if (itemIndex > index) {
            next[`requestItems.${itemIndex - 1}.${match[2]}`] = value;
            continue;
          }
        }
        next[key] = value;
      }
      return next;
    });
  }, []);

  const updateRequestItem = useCallback(
    (index: number, field: keyof RequestItemFormData, value: string | number) => {
      setRequestItems((prev) =>
        prev.map((item, i) =>
          i === index ? { ...item, [field]: value } : item,
        ),
      );
      if (field === "productId") {
        rememberSelectedProduct(Number(value));
      }
      clearFieldErrors([`requestItems.${index}.${field}`]);
    },
    [rememberSelectedProduct, clearFieldErrors],
  );

  // ── Return handlers ──────────────────────────────────────
  const addReturnItem = useCallback(() => {
    setReturnItems((prev) => [...prev, { ...EMPTY_RETURN_ITEM }]);
  }, []);

  const removeReturnItem = useCallback((index: number) => {
    setReturnItems((prev) =>
      prev.length <= 1 ? prev : prev.filter((_, i) => i !== index),
    );
    setFieldErrors((prev) => {
      const next: Record<string, string> = {};
      for (const [key, value] of Object.entries(prev)) {
        if (key.startsWith(`returnItems.${index}.`)) continue;
        const match = key.match(/^returnItems\.(\d+)\.(.+)$/);
        if (match) {
          const itemIndex = Number(match[1]);
          if (itemIndex > index) {
            next[`returnItems.${itemIndex - 1}.${match[2]}`] = value;
            continue;
          }
        }
        next[key] = value;
      }
      return next;
    });
  }, []);

  const updateReturnItem = useCallback(
    (
      index: number,
      field: keyof ReturnActionItem,
      value: string | number | boolean,
    ) => {
      setReturnItems((prev) =>
        prev.map((item, i) => {
          if (i !== index) return item;
          if (field === "reason" && String(value) !== "autre") {
            return {
              ...item,
              reason: String(value),
              customReason: "",
            };
          }
          return { ...item, [field]: value };
        }),
      );
      if (field === "productId") {
        rememberSelectedProduct(Number(value));
      }
      clearFieldErrors([`returnItems.${index}.${field}`]);
    },
    [rememberSelectedProduct, clearFieldErrors],
  );

  // ── Validation ───────────────────────────────────────────
  const validate = useCallback((): Record<string, string> => {
    const errors: Record<string, string> = {};

    if (!site) {
      errors.site = "Chantier introuvable";
      return errors;
    }

    if (!date) {
      errors.date = "La date est requise";
    } else if (maxDate && date > maxDate) {
      errors.date = `La date doit être antérieure au ${completionDateLabel}`;
    }

    if (actionType === "export") {
      const parsed = createExportSchema.safeParse({
        date,
        observation,
        shippingMethod,
        exportType: "to-construction-site",
        constructionSiteId: site.id,
        transporterName: exportTransporterName,
        transporterMatricule: exportTransporterMatricule,
        exportItems,
      });
      if (!parsed.success) {
        appendZodIssues(errors, parsed.error.issues);
      }
      if (!exportTransporterName.trim()) {
        errors["transporterName"] = "Le nom du chauffeur est requis";
      }
      if (!exportTransporterMatricule.trim()) {
        errors["transporterMatricule"] =
          "Le matricule voiture du chauffeur est requis";
      }
    } else if (actionType === "request") {
      const parsed = createRequestSchema.safeParse({
        date,
        observation,
        constructionSiteId: site.id,
        requestItems,
      });
      if (!parsed.success) {
        appendZodIssues(errors, parsed.error.issues);
      }
    } else {
      const parsed = createReturnSchema.safeParse({
        date,
        observation,
        constructionSiteId: site.id,
        returnItems,
      });
      if (!parsed.success) {
        appendZodIssues(errors, parsed.error.issues);
      }
      if (!returnTransporterName.trim()) {
        errors["transporterName"] = "Le nom du chauffeur est requis";
      }
      if (!returnTransporterMatricule.trim()) {
        errors["transporterMatricule"] =
          "Le matricule voiture du chauffeur est requis";
      }
    }

    return errors;
  }, [
    site,
    date,
    maxDate,
    completionDateLabel,
    observation,
    actionType,
    shippingMethod,
    exportTransporterName,
    exportTransporterMatricule,
    exportItems,
    requestItems,
    returnTransporterName,
    returnTransporterMatricule,
    returnItems,
  ]);

  const submit = useCallback(async () => {
    if (!site || isLoading) return;
    setError(null);

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setIsLoading(true);
    try {
      if (actionType === "export") {
        const exportItemsDto: CreateExportItemDto[] = exportItems.map(
          (item) => {
            const warehouseStocks = item.warehouseStocks
              .map((entry) => ({
                warehouseId: Number(entry.warehouseId),
                exitedStock: Number(entry.exitedStock || 0),
              }))
              .filter((entry) => entry.exitedStock > 0);
            return {
              productId: Number(item.productId),
              exitedStock: warehouseStocks.reduce(
                (sum, entry) => sum + entry.exitedStock,
                0,
              ),
              unitPrice: Number(item.unitPrice),
              warehouseStocks,
            };
          },
        );

        const payload: CreateHistoryExportDto = {
          date,
          observation: observation.trim() || undefined,
          shippingMethod: shippingMethod.trim(),
          constructionSiteId: site.id,
          transporterName: exportTransporterName.trim(),
          transporterMatricule: exportTransporterMatricule.trim(),
          exportItems: exportItemsDto,
        };
        await createExportHistoryAction(payload);
        useConfirmedExportStore.getState().reset();
        toast.success("Sortie ajoutée à l'historique du chantier");
      } else if (actionType === "request") {
        await createRequestHistoryAction({
          date,
          observation: observation.trim() || undefined,
          constructionSiteId: site.id,
          requestItems: requestItems.map((item) => ({
            productId: Number(item.productId),
            requestedStock: Number(item.requestedStock),
          })),
        });
        useConfirmedRequestStore.getState().reset();
        toast.success("Demande ajoutée à l'historique du chantier");
      } else {
        const returnItemsDto = returnItems.map((item) => {
          const reasonLabel =
            item.reason === "autre"
              ? item.customReason?.trim()
              : RETURN_REASONS.find((r) => r.id === item.reason)?.label;
          return {
            productId: Number(item.productId),
            returnedStock: Number(item.returnedStock),
            reason: reasonLabel || undefined,
            restock: item.restock,
          };
        });

        await createReturnHistoryAction({
          date,
          observation: observation.trim() || undefined,
          constructionSiteId: site.id,
          transporterName: returnTransporterName.trim(),
          transporterMatricule: returnTransporterMatricule.trim(),
          returnItems: returnItemsDto,
        });
        useConfirmedReturnStore.getState().reset();
        toast.success("Retour ajouté à l'historique du chantier");
      }

      onSuccess(actionType);
    } catch (err: unknown) {
      setError(
        extractApiError(err, "Erreur lors de l'ajout de l'action au chantier"),
      );
    } finally {
      setIsLoading(false);
    }
  }, [
    site,
    isLoading,
    validate,
    actionType,
    exportItems,
    requestItems,
    returnItems,
    date,
    observation,
    shippingMethod,
    exportTransporterName,
    exportTransporterMatricule,
    returnTransporterName,
    returnTransporterMatricule,
    onSuccess,
  ]);

  return {
    actionType,
    setActionType,
    date,
    setDate,
    observation,
    setObservation,
    maxDate,
    completionDateLabel,

    shippingMethod,
    setShippingMethod,
    exportTransporterName,
    setExportTransporterName,
    exportTransporterMatricule,
    setExportTransporterMatricule,
    exportItems,
    addExportItem,
    removeExportItem,
    updateExportItem,
    updateExportWarehouseStock,

    requestItems,
    addRequestItem,
    removeRequestItem,
    updateRequestItem,

    returnTransporterName,
    setReturnTransporterName,
    returnTransporterMatricule,
    setReturnTransporterMatricule,
    returnItems,
    addReturnItem,
    removeReturnItem,
    updateReturnItem,

    warehouseNames,

    productOptions,
    loadingProducts,
    productsError,
    hasMoreProducts,
    loadingMoreProducts,
    handleProductOpen,
    handleProductSearch,
    handleProductLoadMore,

    fieldErrors,
    error,
    isLoading,
    submit,
  };
}
