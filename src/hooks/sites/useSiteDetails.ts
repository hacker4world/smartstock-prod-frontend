import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { updateConstructionSite } from "@/services/construction-site.service";
import { useConstructionSiteStore } from "@/store/constructionSiteStore";
import { useRemoteManagerOptions } from "@/hooks/sites/useRemoteManagerOptions";
import { toast } from "sonner";
import type { SiteModel } from "@/models/Site.model";
import { mapToSiteModel } from "@/models/Site.model";
import type { UpdateConstructionSiteRequest } from "@/models/ConstructionSite.model";
import {
  updateSiteSchema,
  type UpdateSiteFormData,
} from "@/models/form-validations/construction-site.schema";
import type { IconSelectOption } from "@/components/reusables/CustomSelect";
import axios from "axios";

interface UseSiteDetailsReturn {
  form: ReturnType<typeof useForm<UpdateSiteFormData>>;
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
  onSubmit: (data: UpdateSiteFormData) => Promise<void>;
  reset: () => void;
  setError: (error: string | null) => void;
}

export function useSiteDetails(
  site: SiteModel,
  onSuccess: () => void,
): UseSiteDetailsReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    selected: site.managers.map((manager) => ({
      id: manager.id,
      label: manager.name,
    })),
  });

  const form = useForm<UpdateSiteFormData>({
    resolver: zodResolver(updateSiteSchema),
    defaultValues: {
      name: site.name ?? "",
      address: site.address ?? "",
      locationType: site.locationType ?? "manual",
      lat: site.lat ?? null,
      long: site.long ?? null,
      managerIds: site.managers.map((manager) => manager.id),
    },
  });

  const onSubmit = async (data: UpdateSiteFormData) => {
    setIsLoading(true);
    setError(null);

    try {
      const payload: UpdateConstructionSiteRequest = {
        name: data.name,
        address: data.address,
        locationType: data.locationType,
        lat: data.locationType === "map" ? (data.lat ?? null) : null,
        long: data.locationType === "map" ? (data.long ?? null) : null,
        managerIds: data.managerIds,
      };
      const response = await updateConstructionSite(site.id, payload);
      const siteModel = mapToSiteModel(response.data);

      useConstructionSiteStore.getState().updateSite(site.id, siteModel);

      toast("Chantier modifié avec succès");
      form.reset();
      onSuccess();
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response) {
          const apiMessage = (err.response.data as { message?: string })
            ?.message;
          setError(apiMessage || "Erreur lors de la modification du chantier");
        } else {
          setError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        }
      } else {
        setError("Erreur lors de la modification du chantier");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    form.reset({
      name: site.name ?? "",
      address: site.address ?? "",
      locationType: site.locationType ?? "manual",
      lat: site.lat ?? null,
      long: site.long ?? null,
      managerIds: site.managers.map((manager) => manager.id),
    });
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
    setError,
  };
}
