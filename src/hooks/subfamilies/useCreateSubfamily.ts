import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { createSubfamily } from "@/services/subfamily.service";
import { useSubfamilyStore } from "@/store/subfamilyStore";
import { useRemoteFamilyOptions } from "@/hooks/families/useRemoteFamilyOptions";
import { toast } from "sonner";
import {
  CreateSubfamilyDto,
  mapToSubfamilyModel,
} from "@/models/Subfamily.model";
import { IconSelectOption } from "@/components/reusables/CustomSelect";
import { z } from "zod";
import axios from "axios";

const createSubfamilySchema = z.object({
  name: z.string().min(1, "Le nom est requis"),
  familyId: z.union([z.string().min(1, "La famille est requise"), z.number()]),
});

type CreateSubfamilyFormData = z.infer<typeof createSubfamilySchema>;

interface UseCreateSubfamilyReturn {
  form: ReturnType<typeof useForm<CreateSubfamilyFormData>>;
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
  onSubmit: (data: CreateSubfamilyFormData) => Promise<void>;
  reset: () => void;
}

export function useCreateSubfamily(
  onSuccess: () => void,
): UseCreateSubfamilyReturn {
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
  } = useRemoteFamilyOptions();

  const form = useForm<CreateSubfamilyFormData>({
    resolver: zodResolver(createSubfamilySchema),
    defaultValues: {
      name: "",
      familyId: "",
    },
  });

  const onSubmit = async (data: CreateSubfamilyFormData) => {
    setIsLoading(true);
    setError(null);

    try {
      const payload: CreateSubfamilyDto = {
        name: data.name,
        familyId: Number(data.familyId),
      };
      const response = await createSubfamily(payload);

      useSubfamilyStore
        .getState()
        .addSubfamily(mapToSubfamilyModel(response.data));

      toast("Sous-famille ajoutée avec succès");
      form.reset();
      onSuccess();
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response) {
          const apiMessage = (err.response.data as { message?: string })
            ?.message;
          setError(
            apiMessage || "Erreur lors de la création de la sous-famille",
          );
        } else {
          setError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        }
      } else {
        setError("Erreur lors de la création de la sous-famille");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    form.reset();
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
    reset: resetForm,
  };
}
