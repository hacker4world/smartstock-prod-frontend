import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useEffect, useMemo } from "react";
import { useUnitStore } from "@/store/unitStore";
import { useWarehouseStore } from "@/store/warehouseStore";
import { useCategoryOptionsStore } from "@/store/categoryOptionsStore";
import { getAllUnits } from "@/services/unit.service";
import { getAllWarehouses } from "@/services/warehouse.service";
import { productClient } from "@/services/product.service";
import {
  productToArticleModel,
  UpdateProductRequest,
  ArticleModel,
} from "@/models/Product.model";
import { useProductStore } from "@/store/productStore";
import { IconSelectOption } from "@/components/reusables/CustomSelect";
import { toast } from "sonner";
import { z } from "zod";
import axios from "axios";

const updateProductSchema = z.object({
  name: z.string().min(1, "Le nom est requis"),
  minimumStock: z.string().min(1, "Le stock minimum est requis"),
  warehouseId: z.string().min(1, "Le dépôt est requis"),
  unitId: z.string().min(1, "L'unité est requise"),
  categoryId: z.string().min(1, "La catégorie est requise"),
});

type UpdateProductFormData = z.infer<typeof updateProductSchema>;

interface UseProductDetailsReturn {
  form: ReturnType<typeof useForm<UpdateProductFormData>>;
  isLoading: boolean;
  error: string | null;

  // Unit
  unitOptions: IconSelectOption[];
  loadingUnits: boolean;
  unitsError: string | null;

  // Warehouse
  warehouseOptions: IconSelectOption[];
  loadingWarehouses: boolean;
  warehousesError: string | null;

  // Category
  categoryOptions: IconSelectOption[];
  loadingCategories: boolean;
  categoriesError: string | null;
  handleCategorySearch: (query: string) => Promise<void>;
  setError: any;

  // Actions
  onSubmit: (data: UpdateProductFormData) => Promise<void>;
  reset: () => void;
}

export function useProductDetails(
  article: ArticleModel | null,
  onSuccess: () => void,
): UseProductDetailsReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Unit state ──────────────────────────────────────────
  const [unitOptions, setUnitOptions] = useState<IconSelectOption[]>([]);
  const [loadingUnits, setLoadingUnits] = useState(false);
  const [unitsError, setUnitsError] = useState<string | null>(null);

  // ── Warehouse state ─────────────────────────────────────
  const [warehouseOptions, setWarehouseOptions] = useState<IconSelectOption[]>(
    [],
  );
  const [loadingWarehouses, setLoadingWarehouses] = useState(false);
  const [warehousesError, setWarehousesError] = useState<string | null>(null);

  // ── Category state ──────────────────────────────────────
  // Options come from the dedicated "category options" store (see below), so
  // only the search state still lives here.
  const [categorySearchQuery, setCategorySearchQuery] = useState("");

  const form = useForm<UpdateProductFormData>({
    resolver: zodResolver(updateProductSchema),
    defaultValues: {
      name: "",
      minimumStock: "",
      warehouseId: "",
      unitId: "",
      categoryId: "",
    },
  });

  // ── Populate form when article changes ─────────────────
  useEffect(() => {
    if (article) {
      form.reset({
        name: article.name,
        minimumStock: String(article.minimumStock),
        warehouseId: String(article.warehouseId),
        unitId: String(article.unitId),
        categoryId: String(article.categoryId),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [article]);

  // ── Load units on mount ─────────────────────────────────
  useEffect(() => {
    const store = useUnitStore.getState();

    if (store.units.length > 0) {
      setUnitOptions(store.units.map((u) => ({ value: u.id, label: u.name })));
      return;
    }

    loadUnitsFromApi();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Load warehouses on mount ────────────────────────────
  useEffect(() => {
    const store = useWarehouseStore.getState();

    if (store.warehouses.length > 0) {
      setWarehouseOptions(
        store.warehouses.map((w) => ({ value: w.id, label: w.name })),
      );
      return;
    }

    loadWarehousesFromApi();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Load categories on mount ────────────────────────────
  // Uses the dedicated "category options" store, which fetches all categories
  // (id + name) once from the API and caches them.
  const loadCategoryOptions = useCategoryOptionsStore(
    (state) => state.loadCategoryOptions,
  );
  const cachedCategoryOptions = useCategoryOptionsStore(
    (state) => state.categoryOptions,
  );
  const categoryOptionsError = useCategoryOptionsStore((state) => state.error);
  const loadingCategoryOptions = useCategoryOptionsStore(
    (state) => state.isLoading,
  );

  useEffect(() => {
    loadCategoryOptions();
  }, [loadCategoryOptions]);

  const categoryOptions: IconSelectOption[] = useMemo(() => {
    const query = categorySearchQuery.trim().toLowerCase();
    const matches = query
      ? cachedCategoryOptions.filter((c) =>
          c.name.toLowerCase().includes(query),
        )
      : cachedCategoryOptions;
    return matches.map((c) => ({ value: c.id, label: c.name }));
  }, [cachedCategoryOptions, categorySearchQuery]);

  const loadingCategories = loadingCategoryOptions;
  const categoriesError = categoryOptionsError;

  // ── Category search (filters the cached options client-side) ────
  const handleCategorySearch = async (query: string) => {
    setCategorySearchQuery(query);
  };

  // ── API loaders ─────────────────────────────────────────

  const loadUnitsFromApi = async () => {
    setLoadingUnits(true);
    setUnitsError(null);

    try {
      const response = await getAllUnits();
      const items = response.data;
      setUnitOptions(items.map((u) => ({ value: u.id, label: u.name })));
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response) {
          const apiMessage = (err.response.data as { message?: string })
            ?.message;
          setUnitsError(apiMessage || "Erreur lors du chargement des unités");
        } else {
          setUnitsError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        }
      } else {
        setUnitsError("Erreur lors du chargement des unités");
      }
    } finally {
      setLoadingUnits(false);
    }
  };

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

  // ── Form submission ─────────────────────────────────────
  const onSubmit = async (data: UpdateProductFormData) => {
    if (!article) return;

    setIsLoading(true);
    setError(null);

    try {
      const payload: UpdateProductRequest = {
        name: data.name,
        minimumStock: Number(data.minimumStock),
        unitId: Number(data.unitId),
        warehouseId: Number(data.warehouseId),
        categoryId: Number(data.categoryId),
      };

      const response = await productClient.update(article.id, payload);
      const updatedProduct = response.data.data;

      useProductStore
        .getState()
        .updateArticle(article.id, productToArticleModel(updatedProduct));

      toast("Produit modifié avec succès");
      onSuccess();
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response) {
          const apiMessage = (err.response.data as { message?: string })
            ?.message;
          setError(apiMessage || "Erreur lors de la modification du produit");
        } else {
          setError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        }
      } else {
        setError("Erreur lors de la modification du produit");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    form.reset();
    setError(null);
    setCategorySearchQuery("");
  };

  return {
    setError,
    form,
    isLoading,
    error,

    // Unit
    unitOptions,
    loadingUnits,
    unitsError,

    // Warehouse
    warehouseOptions,
    loadingWarehouses,
    warehousesError,

    // Category
    categoryOptions,
    loadingCategories,
    categoriesError,
    handleCategorySearch,

    // Actions
    onSubmit,
    reset: resetForm,
  };
}
