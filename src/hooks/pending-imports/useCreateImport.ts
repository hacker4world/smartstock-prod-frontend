// /src/hooks/pending-imports/useCreateImport.ts
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useEffect, useCallback } from "react";
import { IconSelectOption } from "@/components/reusables/CustomSelect";
import {
  getAllSuppliers,
  getFilteredSuppliers,
} from "@/services/supplier.service";
import {
  getAllManufacturers,
  getFilteredManufacturers,
} from "@/services/manufacturer.service";
import { productClient } from "@/services/product.service";
import { useSupplierStore } from "@/store/supplierStore";
import { useManufacturerStore } from "@/store/manufacturerStore";
import {
  createImportSchema,
  CreateImportFormData,
  ImportItemFormData,
} from "@/models/form-validations/import.schema";
import axios from "axios";

export type ImportTab = "basic" | "products" | "documents";

const EMPTY_ITEM: ImportItemFormData = {
  productId: "",
  enteredStock: "",
  unitPrice: "",
};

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
  handleSupplierSearch: (query: string) => Promise<void>;

  // Manufacturer
  manufacturerOptions: IconSelectOption[];
  loadingManufacturers: boolean;
  manufacturersError: string | null;
  handleManufacturerSearch: (query: string) => Promise<void>;

  // Product options (for product items)
  productOptions: IconSelectOption[];
  loadingProducts: boolean;
  productsError: string | null;
  handleProductSearch: (query: string) => Promise<void>;

  // Product items management
  importItems: ImportItemFormData[];
  addItem: () => void;
  removeItem: (index: number) => void;
  updateItem: (
    index: number,
    field: keyof ImportItemFormData,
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
  reset: () => void;
}

export function useCreateImport(onSuccess: () => void): UseCreateImportReturn {
  const [activeTab, setActiveTab] = useState<ImportTab>("basic");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Supplier state ──────────────────────────────────────
  const [supplierOptions, setSupplierOptions] = useState<IconSelectOption[]>(
    [],
  );
  const [loadingSuppliers, setLoadingSuppliers] = useState(false);
  const [suppliersError, setSuppliersError] = useState<string | null>(null);

  // ── Manufacturer state ──────────────────────────────────
  const [manufacturerOptions, setManufacturerOptions] = useState<
    IconSelectOption[]
  >([]);
  const [loadingManufacturers, setLoadingManufacturers] = useState(false);
  const [manufacturersError, setManufacturersError] = useState<string | null>(
    null,
  );

  // ── Product options state ───────────────────────────────
  const [productOptions, setProductOptions] = useState<IconSelectOption[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [productsError, setProductsError] = useState<string | null>(null);

  // ── Product items local state ───────────────────────────
  const [importItems, setImportItems] = useState<ImportItemFormData[]>([
    { ...EMPTY_ITEM },
  ]);

  // ── Files state ─────────────────────────────────────────
  const [bonDeCommandeFile, setBonDeCommandeFile] = useState<File | null>(null);
  const [bonDeLivraisonFile, setBonDeLivraisonFile] = useState<File | null>(
    null,
  );

  const form = useForm<CreateImportFormData>({
    resolver: zodResolver(createImportSchema),
    defaultValues: {
      date: "",
      observation: "",
      supplierId: "",
      manufacturerId: "",
      importItems: [{ ...EMPTY_ITEM }],
    },
  });

  // ── Load suppliers on mount ─────────────────────────────
  useEffect(() => {
    const store = useSupplierStore.getState();
    if (store.suppliers.length > 0) {
      setSupplierOptions(
        store.suppliers.map((s) => ({ value: s.id, label: s.name })),
      );
      return;
    }
    loadSuppliersFromApi();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Load manufacturers on mount ─────────────────────────
  useEffect(() => {
    const store = useManufacturerStore.getState();
    if (store.manufacturers.length > 0) {
      setManufacturerOptions(
        store.manufacturers.map((m) => ({ value: m.id, label: m.name })),
      );
      return;
    }
    loadManufacturersFromApi();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Load ALL products on mount (initial list) ───────────
  useEffect(() => {
    loadAllProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── API loaders ─────────────────────────────────────────

  const loadSuppliersFromApi = async () => {
    setLoadingSuppliers(true);
    setSuppliersError(null);
    try {
      const response = await getAllSuppliers();
      setSupplierOptions(
        response.data.map((s) => ({ value: s.id, label: s.name })),
      );
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response) {
          const apiMessage = (err.response.data as { message?: string })
            ?.message;
          setSuppliersError(
            apiMessage || "Erreur lors du chargement des fournisseurs",
          );
        } else {
          setSuppliersError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        }
      } else {
        setSuppliersError("Erreur lors du chargement des fournisseurs");
      }
    } finally {
      setLoadingSuppliers(false);
    }
  };

  const loadManufacturersFromApi = async () => {
    setLoadingManufacturers(true);
    setManufacturersError(null);
    try {
      const response = await getAllManufacturers();
      setManufacturerOptions(
        response.data.map((m) => ({ value: m.id, label: m.name })),
      );
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response) {
          const apiMessage = (err.response.data as { message?: string })
            ?.message;
          setManufacturersError(
            apiMessage || "Erreur lors du chargement des fabricants",
          );
        } else {
          setManufacturersError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        }
      } else {
        setManufacturersError("Erreur lors du chargement des fabricants");
      }
    } finally {
      setLoadingManufacturers(false);
    }
  };

  // Loads all products in one go — initial list before any search
  const loadAllProducts = async () => {
    setLoadingProducts(true);
    setProductsError(null);
    try {
      const response = await productClient.getFiltered({
        page: 1,
        pageSize: 200,
      });
      const items = response.data.data.items;
      setProductOptions(
        items.map((p) => ({
          value: p.id,
          label: `${p.name} (stock: ${p.stock})`,
        })),
      );
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response) {
          const apiMessage = (err.response.data as { message?: string })
            ?.message;
          setProductsError(
            apiMessage || "Erreur lors du chargement des produits",
          );
        } else {
          setProductsError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        }
      } else {
        setProductsError("Erreur lors du chargement des produits");
      }
    } finally {
      setLoadingProducts(false);
    }
  };

  // ── Search handlers (triggered on Enter key via onSearch) ──

  const handleSupplierSearch = async (query: string) => {
    setLoadingSuppliers(true);
    setSuppliersError(null);
    try {
      const response = await getFilteredSuppliers({
        page: 1,
        pageSize: 50,
        filters: query.trim() ? { name: query.trim() } : undefined,
      });
      setSupplierOptions(
        response.data.items.map((s) => ({ value: s.id, label: s.name })),
      );
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response) {
          const apiMessage = (err.response.data as { message?: string })
            ?.message;
          setSuppliersError(
            apiMessage || "Erreur lors de la recherche des fournisseurs",
          );
        } else {
          setSuppliersError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        }
      } else {
        setSuppliersError("Erreur lors de la recherche des fournisseurs");
      }
    } finally {
      setLoadingSuppliers(false);
    }
  };

  const handleManufacturerSearch = async (query: string) => {
    setLoadingManufacturers(true);
    setManufacturersError(null);
    try {
      const response = await getFilteredManufacturers({
        page: 1,
        pageSize: 50,
        filters: query.trim() ? { name: query.trim() } : undefined,
      });
      setManufacturerOptions(
        response.data.items.map((m) => ({ value: m.id, label: m.name })),
      );
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response) {
          const apiMessage = (err.response.data as { message?: string })
            ?.message;
          setManufacturersError(
            apiMessage || "Erreur lors de la recherche des fabricants",
          );
        } else {
          setManufacturersError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        }
      } else {
        setManufacturersError("Erreur lors de la recherche des fabricants");
      }
    } finally {
      setLoadingManufacturers(false);
    }
  };

  const handleProductSearch = async (query: string) => {
    setLoadingProducts(true);
    setProductsError(null);
    try {
      const response = await productClient.getFiltered({
        page: 1,
        pageSize: 50,
        filters: query.trim() ? { name: query.trim() } : undefined,
      });
      const items = response.data.data.items;
      setProductOptions(
        items.map((p) => ({
          value: p.id,
          label: `${p.name} (stock: ${p.stock})`,
        })),
      );
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response) {
          const apiMessage = (err.response.data as { message?: string })
            ?.message;
          setProductsError(
            apiMessage || "Erreur lors de la recherche des produits",
          );
        } else {
          setProductsError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        }
      } else {
        setProductsError("Erreur lors de la recherche des produits");
      }
    } finally {
      setLoadingProducts(false);
    }
  };

  // ── Tab navigation ──────────────────────────────────────
  const goToNextTab = useCallback(() => {
    setActiveTab((prev) => {
      if (prev === "basic") return "products";
      if (prev === "products") return "documents";
      return prev;
    });
  }, []);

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

  const updateItem = useCallback(
    (index: number, field: keyof ImportItemFormData, value: string) => {
      setImportItems((prev) =>
        prev.map((item, i) =>
          i === index ? { ...item, [field]: value } : item,
        ),
      );
    },
    [],
  );

  // ── Form submission (placeholder) ───────────────────────
  const onSubmit = async (data: CreateImportFormData) => {
    const payload = {
      ...data,
      importItems,
    };
    console.log("Submit payload (not implemented yet):", payload);
    // TODO: Implement API call in the future
  };

  const reset = () => {
    form.reset();
    setImportItems([{ ...EMPTY_ITEM }]);
    setBonDeCommandeFile(null);
    setBonDeLivraisonFile(null);
    setActiveTab("basic");
    setError(null);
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
    handleSupplierSearch,
    manufacturerOptions,
    loadingManufacturers,
    manufacturersError,
    handleManufacturerSearch,
    productOptions,
    loadingProducts,
    productsError,
    handleProductSearch,
    importItems,
    addItem,
    removeItem,
    updateItem,
    bonDeCommandeFile,
    bonDeLivraisonFile,
    setBonDeCommandeFile,
    setBonDeLivraisonFile,
    isLoading,
    error,
    onSubmit,
    reset,
  };
}
