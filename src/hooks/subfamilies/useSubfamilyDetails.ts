import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { updateSubfamily } from "@/services/subfamily.service";
import { useSubfamilyStore } from "@/store/subfamilyStore";
import { useRemoteFamilyOptions } from "@/hooks/families/useRemoteFamilyOptions";
import { toast } from "sonner";
import {
  SubfamilyModel,
  UpdateSubfamilyDto,
  mapToSubfamilyModel,
} from "@/models/Subfamily.model";
import { IconSelectOption } from "@/components/reusables/CustomSelect";
import {
  updateSubfamilySchema,
  type UpdateSubfamilyFormData,
} from "@/models/form-validations/subfamily.schema";
import axios from "axios";

interface UseSubfamilyDetailsReturn {
  form: ReturnType<typeof useForm<UpdateSubfamilyFormData>>;
  isLoading: boolean;
  error: string | null;
  familyOptions: IconSelectOption[];
  loadingFamilies: boolean;
  familyError: string | null;
  hasMoreFamilies: boolean;
  loadingMoreFamilies: boolean;
  handleFamilyOpen: () => void;
  handleFamilySearch: (query: string) => Promise<void>;
  handleFamilyLoadMore: () => void;
  onSubmit: (data: UpdateSubfamilyFormData) => Promise<void>;
  reset: () => void;
  setError: (error: string | null) => void;
}

export function useSubfamilyDetails(
  subfamily: SubfamilyModel,
  onSuccess: () => void,
): UseSubfamilyDetailsReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Family state (fetched from the API on open / search, never cached) ──
  const {
    options: familyOptions,
    isLoading: loadingFamilies,
    isLoadingMore: loadingMoreFamilies,
    hasMore: hasMoreFamilies,
    error: familyError,
    handleOpen: handleFamilyOpen,
    handleSearch: handleFamilySearch,
    loadMore: handleFamilyLoadMore,
    reset: resetFamilyOptions,
  } = useRemoteFamilyOptions({
    selectedId: subfamily.familyId ?? null,
    selectedLabel: subfamily.familyName ?? null,
  });

  const form = useForm<UpdateSubfamilyFormData>({
    resolver: zodResolver(updateSubfamilySchema),
    defaultValues: {
      name: subfamily?.name ?? "",
      familyId: subfamily?.familyId?.toString() ?? "",
    },
  });

  const onSubmit = async (data: UpdateSubfamilyFormData) => {
    setIsLoading(true);
    setError(null);

    try {
      const payload: UpdateSubfamilyDto = {
        name: data.name,
        familyId: Number(data.familyId),
      };

      const response = await updateSubfamily(subfamily.id, payload);

      useSubfamilyStore
        .getState()
        .updateSubfamily(subfamily.id, mapToSubfamilyModel(response.data));

      toast("Sous-famille modifiée avec succès");
      form.reset();
      onSuccess();
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response) {
          const apiMessage = (err.response.data as { message?: string })
            ?.message;
          setError(
            apiMessage || "Erreur lors de la modification de la sous-famille",
          );
        } else {
          setError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        }
      } else {
        setError("Erreur lors de la modification de la sous-famille");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const reset = () => {
    form.reset({
      name: subfamily?.name ?? "",
      familyId: subfamily?.familyId?.toString() ?? "",
    });
    setError(null);
    resetFamilyOptions();
  };

  return {
    form,
    isLoading,
    error,
    familyOptions,
    loadingFamilies,
    familyError,
    hasMoreFamilies,
    loadingMoreFamilies,
    handleFamilyOpen,
    handleFamilySearch,
    handleFamilyLoadMore,
    onSubmit,
    reset,
    setError,
  };
}
