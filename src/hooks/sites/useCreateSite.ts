import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { createConstructionSite } from "@/services/construction-site.service";
import { createProject } from "@/services/project.service";
import { useConstructionSiteStore } from "@/store/constructionSiteStore";
import { useRemoteManagerOptions } from "@/hooks/sites/useRemoteManagerOptions";
import { toast } from "sonner";
import { CreateConstructionSiteRequest } from "@/models/ConstructionSite.model";
import { mapToSiteModel } from "@/models/Site.model";
import {
  createSiteSchema,
  CreateSiteFormData,
} from "@/models/form-validations/construction-site.schema";
import { IconSelectOption } from "@/components/reusables/CustomSelect";
import axios from "axios";

interface UseCreateSiteReturn {
  form: ReturnType<typeof useForm<CreateSiteFormData>>;
  isLoading: boolean;
  error: string | null;
  managerOptions: IconSelectOption[];
  loadingManagers: boolean;
  managerError: string | null;
  hasMoreManagers: boolean;
  loadingMoreManagers: boolean;
  handleManagerOpen: () => void;
  handleManagerSearch: (query: string) => Promise<void>;
  handleManagerLoadMore: () => void;
  onSubmit: (
    data: CreateSiteFormData,
    projectNames?: string[],
  ) => Promise<void>;
  reset: () => void;
}

export function useCreateSite(onSuccess: () => void): UseCreateSiteReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<CreateSiteFormData>({
    resolver: zodResolver(createSiteSchema),
    defaultValues: {
      name: "",
      address: "",
      locationType: "manual",
      lat: null,
      long: null,
      managerIds: [],
    },
  });

  const watchedManagerIds = form.watch("managerIds") ?? [];

  // ── Manager state (fetched from the API on open / search, never cached) ──
  const {
    options: managerOptions,
    isLoading: loadingManagers,
    isLoadingMore: loadingMoreManagers,
    hasMore: hasMoreManagers,
    error: managerError,
    handleOpen: handleManagerOpen,
    handleSearch: handleManagerSearch,
    loadMore: handleManagerLoadMore,
    reset: resetManagerOptions,
  } = useRemoteManagerOptions({
    selected: watchedManagerIds.map((id) => ({ id })),
  });

  const onSubmit = async (
    data: CreateSiteFormData,
    projectNames: string[] = [],
  ) => {
    setIsLoading(true);
    setError(null);

    try {
      const payload: CreateConstructionSiteRequest = {
        name: data.name,
        address: data.address,
        locationType: data.locationType,
        lat: data.locationType === "map" ? (data.lat ?? null) : null,
        long: data.locationType === "map" ? (data.long ?? null) : null,
        managerIds: data.managerIds,
      };
      const response = await createConstructionSite(payload);
      const siteModel = mapToSiteModel(response.data);

      useConstructionSiteStore.getState().addSite(siteModel);

      const failedProjects: string[] = [];
      for (const projectName of projectNames) {
        try {
          await createProject({
            name: projectName,
            constructionSiteId: response.data.id,
            status: "in_progress",
          });
        } catch {
          failedProjects.push(projectName);
        }
      }

      if (failedProjects.length > 0) {
        toast.error(
          "Chantier ajouté, mais certains projets n'ont pas pu être créés",
          { description: failedProjects.join(", ") },
        );
      } else if (projectNames.length > 0) {
        toast("Chantier et projets ajoutés avec succès");
      } else {
        toast("Chantier ajouté avec succès");
      }

      form.reset();
      onSuccess();
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response) {
          const apiMessage = (err.response.data as { message?: string })
            ?.message;
          setError(apiMessage || "Erreur lors de la création du chantier");
        } else {
          setError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        }
      } else {
        setError("Erreur lors de la création du chantier");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    form.reset();
    setError(null);
    resetManagerOptions();
  };

  return {
    form,
    isLoading,
    error,
    managerOptions,
    loadingManagers,
    managerError,
    hasMoreManagers,
    loadingMoreManagers,
    handleManagerOpen,
    handleManagerSearch,
    handleManagerLoadMore,
    onSubmit,
    reset: resetForm,
  };
}
