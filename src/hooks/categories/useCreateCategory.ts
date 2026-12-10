import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { createCategory } from "@/services/category.service";
import { useCategoryStore } from "@/store/categoryStore";
import { useRemoteSubfamilyOptions } from "@/hooks/subfamilies/useRemoteSubfamilyOptions";
import { toast } from "sonner";
import { CreateCategoryDto, mapToCategoryModel } from "@/models/Category.model";
import { IconSelectOption } from "@/components/reusables/CustomSelect";
import { z } from "zod";
import axios from "axios";

const createCategorySchema = z.object({
  name: z.string().min(1, "Le nom est requis"),
  subfamilyId: z.number({ required_error: "La sous-famille est requise" }),
});

type CreateCategoryFormData = z.infer<typeof createCategorySchema>;

interface UseCreateCategoryReturn {
  form: ReturnType<typeof useForm<CreateCategoryFormData>>;
  isLoading: boolean;
  error: string | null;
  subfamilyOptions: IconSelectOption[];
  loadingSubfamilies: boolean;
  subfamilyError: string | null;
  hasMoreSubfamilies: boolean;
  loadingMoreSubfamilies: boolean;
  handleSubfamilyOpen: () => void;
  handleSubfamilySearch: (query: string) => Promise<void>;
  handleSubfamilyLoadMore: () => void;
  onSubmit: (data: CreateCategoryFormData) => Promise<void>;
  reset: () => void;
}

export function useCreateCategory(
  onSuccess: () => void,
): UseCreateCategoryReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Subfamily state (fetched from the API on open / search, never cached) ──
  const {
    options: subfamilyOptions,
    isLoading: loadingSubfamilies,
    isLoadingMore: loadingMoreSubfamilies,
    hasMore: hasMoreSubfamilies,
    error: subfamilyError,
    handleOpen: handleSubfamilyOpen,
    handleSearch: handleSubfamilySearch,
    loadMore: handleSubfamilyLoadMore,
    reset: resetSubfamilyOptions,
  } = useRemoteSubfamilyOptions();

  const form = useForm<CreateCategoryFormData>({
    resolver: zodResolver(createCategorySchema),
    defaultValues: {
      name: "",
      subfamilyId: undefined,
    },
  });

  const onSubmit = async (data: CreateCategoryFormData) => {
    setIsLoading(true);
    setError(null);

    try {
      const payload: CreateCategoryDto = {
        name: data.name,
        subfamilyId: data.subfamilyId,
      };
      const response = await createCategory(payload);

      useCategoryStore
        .getState()
        .addCategory(mapToCategoryModel(response.data));

      toast("Catégorie ajoutée avec succès");
      form.reset();
      onSuccess();
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response) {
          const apiMessage = (err.response.data as { message?: string })
            ?.message;
          setError(apiMessage || "Erreur lors de la création de la catégorie");
        } else {
          setError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        }
      } else {
        setError("Erreur lors de la création de la catégorie");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    form.reset();
    setError(null);
    resetSubfamilyOptions();
  };

  return {
    form,
    isLoading,
    error,
    subfamilyOptions,
    loadingSubfamilies,
    subfamilyError,
    hasMoreSubfamilies,
    loadingMoreSubfamilies,
    handleSubfamilyOpen,
    handleSubfamilySearch,
    handleSubfamilyLoadMore,
    onSubmit,
    reset: resetForm,
  };
}
