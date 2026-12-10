import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { updateCategory } from "@/services/category.service";
import { useCategoryStore } from "@/store/categoryStore";
import { useRemoteSubfamilyOptions } from "@/hooks/subfamilies/useRemoteSubfamilyOptions";
import { toast } from "sonner";
import {
  CategoryModel,
  UpdateCategoryDto,
  mapToCategoryModel,
} from "@/models/Category.model";
import { IconSelectOption } from "@/components/reusables/CustomSelect";
import {
  updateCategorySchema,
  type UpdateCategoryFormData,
} from "@/models/form-validations/category.schema";
import axios from "axios";

interface UseCategoryDetailsReturn {
  form: ReturnType<typeof useForm<UpdateCategoryFormData>>;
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
  onSubmit: (data: UpdateCategoryFormData) => Promise<void>;
  reset: () => void;
  setError: (error: string | null) => void;
}

export function useCategoryDetails(
  category: CategoryModel,
  onSuccess: () => void,
): UseCategoryDetailsReturn {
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
  } = useRemoteSubfamilyOptions({
    selectedId: category.subfamilyId ?? null,
    selectedLabel: category.subfamilyName ?? null,
  });

  const form = useForm<UpdateCategoryFormData>({
    resolver: zodResolver(updateCategorySchema),
    defaultValues: {
      name: category?.name ?? "",
      subfamilyId: category?.subfamilyId?.toString() ?? "",
    },
  });

  const onSubmit = async (data: UpdateCategoryFormData) => {
    setIsLoading(true);
    setError(null);

    try {
      const payload: UpdateCategoryDto = {
        name: data.name,
        subfamilyId: Number(data.subfamilyId),
      };

      const response = await updateCategory(category.id, payload);

      useCategoryStore
        .getState()
        .updateCategory(category.id, mapToCategoryModel(response.data));

      toast("Catégorie modifiée avec succès");
      form.reset();
      onSuccess();
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response) {
          const apiMessage = (err.response.data as { message?: string })
            ?.message;
          setError(
            apiMessage || "Erreur lors de la modification de la catégorie",
          );
        } else {
          setError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        }
      } else {
        setError("Erreur lors de la modification de la catégorie");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const reset = () => {
    form.reset({
      name: category?.name ?? "",
      subfamilyId: category?.subfamilyId?.toString() ?? "",
    });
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
    reset,
    setError,
  };
}
