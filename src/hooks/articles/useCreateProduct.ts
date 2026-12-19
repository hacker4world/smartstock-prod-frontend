import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useEffect } from "react";
import { getAllUnits } from "@/services/unit.service";
import { getAllWarehouses } from "@/services/warehouse.service";
import { getAllTva } from "@/services/tva.service";
import { productClient } from "@/services/product.service";
import {
  productToArticleModel,
  CreateProductRequest,
} from "@/models/Product.model";
import { useProductStore } from "@/store/productStore";
import { useRemoteCategoryOptions } from "@/hooks/categories/useRemoteCategoryOptions";
import { IconSelectOption } from "@/components/reusables/CustomSelect";
import { toast } from "sonner";
import { z } from "zod";
import axios from "axios";

const createProductSchema = z.object({
  name: z.string().min(1, "Le nom est requis"),
  currentStock: z.string().min(1, "Le stock minimum est requis"),
  warehouseIds: z.array(z.string()).min(1, "Au moins un dépôt est requis"),
  unitId: z.string().min(1, "L'unité est requise"),
  categoryId: z.string().min(1, "La catégorie est requise"),
  tvaId: z.string().min(1, "La TVA est requise"),
});

type CreateProductFormData = z.infer<typeof createProductSchema>;

interface UseCreateProductReturn {
  form: ReturnType<typeof useForm<CreateProductFormData>>;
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

  // TVA
  tvaOptions: IconSelectOption[];
  loadingTvas: boolean;
  tvasError: string | null;

  // Category
  categoryOptions: IconSelectOption[];
  loadingCategories: boolean;
  categoriesError: string | null;
  hasMoreCategories: boolean;
  loadingMoreCategories: boolean;
  handleCategoryOpen: () => void;
  handleCategorySearch: (query: string) => Promise<void>;
  handleCategoryLoadMore: () => void;

  // Actions
  onSubmit: (data: CreateProductFormData) => Promise<void>;
  reset: () => void;
}

export function useCreateProduct(
  onSuccess: () => void,
): UseCreateProductReturn {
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

  // ── TVA state ───────────────────────────────────────────
  const [tvaOptions, setTvaOptions] = useState<IconSelectOption[]>([]);
  const [loadingTvas, setLoadingTvas] = useState(false);
  const [tvasError, setTvasError] = useState<string | null>(null);

  // ── Category state (fetched from the API on open / search, never cached) ──
  const {
    options: categoryOptions,
    isLoading: loadingCategories,
    isLoadingMore: loadingMoreCategories,
    hasMore: hasMoreCategories,
    error: categoriesError,
    handleOpen: handleCategoryOpen,
    handleSearch: handleCategorySearch,
    loadMore: handleCategoryLoadMore,
    reset: resetCategoryOptions,
  } = useRemoteCategoryOptions();

  const form = useForm<CreateProductFormData>({
    resolver: zodResolver(createProductSchema),
    defaultValues: {
      name: "",
      currentStock: "",
      warehouseIds: [],
      unitId: "",
      categoryId: "",
      tvaId: "",
    },
  });

  // ── Load units on mount (always fresh from the API) ─────
  useEffect(() => {
    loadUnitsFromApi();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Load warehouses on mount (always fresh from the API)
  useEffect(() => {
    loadWarehousesFromApi();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Load TVA rates on mount (always fresh from the API)
  useEffect(() => {
    loadTvasFromApi();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
      setWarehouseOptions(
        items.map((w) => ({
          value: w.id,
          label: w.name,
          description: w.address ?? "",
        })),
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

  const loadTvasFromApi = async () => {
    setLoadingTvas(true);
    setTvasError(null);

    try {
      const response = await getAllTva();
      const items = response.data;
      setTvaOptions(
        items.map((tva) => ({
          value: tva.id,
          label: `${Number(tva.amount).toLocaleString("fr-FR")} %`,
        })),
      );
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response) {
          const apiMessage = (err.response.data as { message?: string })
            ?.message;
          setTvasError(apiMessage || "Erreur lors du chargement des TVA");
        } else {
          setTvasError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        }
      } else {
        setTvasError("Erreur lors du chargement des TVA");
      }
    } finally {
      setLoadingTvas(false);
    }
  };

  const onSubmit = async (data: CreateProductFormData) => {
    setIsLoading(true);
    setError(null);

    try {
      const payload: CreateProductRequest = {
        name: data.name,
        minimumStock: Number(data.currentStock),
        unitId: Number(data.unitId),
        warehouseIds: data.warehouseIds.map(Number),
        categoryId: Number(data.categoryId),
        tvaId: Number(data.tvaId),
      };

      const response = await productClient.create(payload);
      const createdProduct = response.data.data;

      useProductStore
        .getState()
        .addArticle(productToArticleModel(createdProduct));

      // Keep the dashboard counters in sync with the new product.
      void useProductStore.getState().fetchStats();

      toast("Produit ajouté avec succès");
      form.reset();
      onSuccess();
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response) {
          const apiMessage = (err.response.data as { message?: string })
            ?.message;
          setError(apiMessage || "Erreur lors de la création du produit");
        } else {
          setError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        }
      } else {
        setError("Erreur lors de la création du produit");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    form.reset();
    setError(null);
    resetCategoryOptions();
  };

  return {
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

    // TVA
    tvaOptions,
    loadingTvas,
    tvasError,

    // Category
    categoryOptions,
    loadingCategories,
    categoriesError,
    hasMoreCategories,
    loadingMoreCategories,
    handleCategoryOpen,
    handleCategorySearch,
    handleCategoryLoadMore,

    // Actions
    onSubmit,
    reset: resetForm,
  };
}
