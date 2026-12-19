import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AddressModeInput } from "@/components/reusables/AddressModeInput";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { StatusBanner } from "@/components/reusables/status-banner";
import { CustomSelect } from "@/components/reusables/CustomSelect";
import { SiteModel } from "@/models/Site.model";
import { useSiteDetails } from "@/hooks/sites/useSiteDetails";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";
import { cn } from "@/lib/utils";
import { SiteStatusBadge } from "@/lib/site-status";
import { useEffect, useState } from "react";
import {
  HardHat,
  MapPin,
  User,
  UserRoundPen,
  Loader2,
  Building2,
  Flag,
} from "lucide-react";

interface SiteInformationsTabProps {
  site: SiteModel | null;
  onSuccess?: () => void;
}

/**
 * Informations (view / update) of a construction site.
 *
 * Extracted from the former `SiteDetailsModal`: the edit-mode toggle, the
 * read-only layout, the validated update form (manager select included) and the
 * action buttons are unchanged — only the Dialog wrapper and the inner
 * "Historique" tab are gone (history is now a sibling tab of this page).
 */
export function SiteInformationsTab({
  site,
  onSuccess,
}: SiteInformationsTabProps) {
  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canUpdateSite = permissionSet.has(
    PermissionName.UPDATE_CONSTRUCTION_SITE,
  );

  const [isEditMode, setIsEditMode] = useState(false);

  // Fallback default so the hook is always called (rules of hooks)
  const safeSite: SiteModel = site ?? {
    id: 0,
    name: "",
    address: "",
    locationType: "manual",
    lat: null,
    long: null,
    status: "not_started",
    managerName: "",
    managerId: undefined,
    createdAt: "",
    updatedAt: "",
  };

  const {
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
  } = useSiteDetails(safeSite, () => {
    resetForm();
    setIsEditMode(false);
    onSuccess?.();
  });

  // Reset form and state when the site becomes available or changes
  useEffect(() => {
    if (site) {
      form.reset({
        name: site.name,
        address: site.address,
        locationType: site.locationType ?? "manual",
        lat: site.lat ?? null,
        long: site.long ?? null,
        managerId: site.managerId ?? undefined,
      });
      setError(null);
      setIsEditMode(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [site?.id, site?.name, site?.address, site?.managerId, site?.status]);

  const isCompleted = site?.status === "completed";
  const canEditSite = canUpdateSite && !isCompleted;

  // Toggle edit mode: reset form to site's current data when entering edit
  const handleEditModeChange = (editMode: boolean) => {
    if (!canEditSite && editMode) return;
    setIsEditMode(editMode);
    if (editMode && site) {
      form.reset({
        name: site.name,
        address: site.address,
        locationType: site.locationType ?? "manual",
        lat: site.lat ?? null,
        long: site.long ?? null,
        managerId: site.managerId ?? undefined,
      });
      setError(null);
    }
  };

  // Cancel: discard pending edits and leave edit mode
  const handleCancel = () => {
    resetForm();
    setIsEditMode(false);
  };

  if (!site) {
    return (
      <div className="mt-6 flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="mt-6">
      <div className="w-full rounded-xl border border-border bg-card shadow-sm p-6 space-y-6">
        {/* Edit Mode Toggle (hidden for completed sites) */}
        {!isCompleted && (
          <div
            className={cn(
              "rounded-lg px-4 py-3 flex items-center justify-between border transition-colors",
              isEditMode
                ? "bg-primary/5 border-primary/20"
                : "bg-muted/50 border-border",
            )}
          >
            <div className="flex items-center gap-3">
              <Switch
                id="edit-mode"
                checked={isEditMode}
                onCheckedChange={handleEditModeChange}
                disabled={!canEditSite}
                className="data-[state=checked]:bg-primary"
              />
              <Label
                htmlFor="edit-mode"
                className={cn(
                  "text-sm font-medium",
                  canEditSite ? "cursor-pointer" : "cursor-not-allowed opacity-70",
                )}
              >
                Mode édition
              </Label>
            </div>
            <span
              className={cn(
                "text-xs font-medium px-2.5 py-1 rounded-md transition-colors",
                isEditMode
                  ? "bg-primary/20 text-primary"
                  : "bg-secondary text-secondary-foreground",
              )}
            >
              {!canUpdateSite
                ? "Modification non autorisée"
                : isEditMode
                  ? "Modification activée"
                  : "Lecture seule"}
            </span>
          </div>
        )}

        {isEditMode && canEditSite ? (
          <Form {...form}>
            <form
              id="update-site-form"
              onSubmit={
                canUpdateSite
                  ? form.handleSubmit(onSubmit)
                  : (e) => e.preventDefault()
              }
              className="space-y-4"
            >
              {error && (
                <StatusBanner
                  variant="danger"
                  title="Erreur"
                  description={error}
                />
              )}

              <fieldset
                disabled={isLoading || !canUpdateSite}
                className="space-y-4"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2">
                          <HardHat className="h-3.5 w-3.5 text-muted-foreground" />
                          Nom :
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Nom du chantier"
                            disabled={isLoading || !canUpdateSite}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="address"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel className="flex items-center gap-2">
                          <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                          Adresse :
                        </FormLabel>
                        <FormControl>
                          <AddressModeInput
                            value={field.value ?? ""}
                            onChange={field.onChange}
                            locationType={form.watch("locationType")}
                            onLocationTypeChange={(type) =>
                              form.setValue("locationType", type, {
                                shouldDirty: true,
                                shouldValidate: true,
                              })
                            }
                            lat={form.watch("lat")}
                            long={form.watch("long")}
                            onCoordinatesChange={(coords) => {
                              form.setValue("lat", coords?.lat ?? null, {
                                shouldDirty: true,
                                shouldValidate: true,
                              });
                              form.setValue("long", coords?.lng ?? null, {
                                shouldDirty: true,
                                shouldValidate: true,
                              });
                            }}
                            placeholder="Adresse du chantier"
                            disabled={isLoading || !canUpdateSite}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="managerId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2">
                          <User className="h-3.5 w-3.5 text-muted-foreground" />
                          Responsable :
                        </FormLabel>
                        <FormControl>
                          <CustomSelect
                            options={managerOptions}
                            value={field.value ?? ""}
                            onValueChange={(val) =>
                              field.onChange(Number(val))
                            }
                            onOpen={handleManagerOpen}
                            onSearch={handleManagerSearch}
                            hasMore={hasMoreManagers}
                            isLoadingMore={loadingMoreManagers}
                            isLoading={loadingManagers}
                            error={managerError}
                            onLoadMore={handleManagerLoadMore}
                            placeholder={
                              loadingManagers
                                ? "Chargement des responsables..."
                                : "Sélectionner un responsable"
                            }
                            searchable
                            disabled={
                              isLoading || loadingManagers || !canUpdateSite
                            }
                          />
                        </FormControl>
                        {managerError && (
                          <p className="text-sm font-medium text-destructive mt-1">
                            {managerError}
                          </p>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Flag className="h-3.5 w-3.5 text-muted-foreground" />
                      Statut :
                    </Label>
                    <div className="flex h-10 items-center">
                      <SiteStatusBadge status={site.status ?? "not_started"} />
                    </div>
                  </div>
                </div>
              </fieldset>
            </form>
          </Form>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <HardHat className="h-3.5 w-3.5 text-muted-foreground" />
                Nom :
              </Label>
              <Input value={site.name} disabled className="bg-muted/50" />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                Adresse :
              </Label>
              <Input value={site.address} disabled className="bg-muted/50" />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <User className="h-3.5 w-3.5 text-muted-foreground" />
                Responsable :
              </Label>
              <Input value={site.managerName} disabled className="bg-muted/50" />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Flag className="h-3.5 w-3.5 text-muted-foreground" />
                Statut :
              </Label>
              <div className="flex h-10 items-center">
                <SiteStatusBadge status={site.status ?? "not_started"} />
              </div>
            </div>
          </div>
        )}

        {/* Actions (hidden for completed sites) */}
        {!isCompleted && (
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            {isEditMode && (
              <Button
                variant="outline"
                onClick={handleCancel}
                disabled={isLoading}
              >
                Annuler
              </Button>
            )}
            {isEditMode ? (
              <Button
                type="submit"
                form="update-site-form"
                disabled={isLoading || !canUpdateSite}
                className="gap-2"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <UserRoundPen className="h-4 w-4" />
                )}
                Modifier le chantier
              </Button>
            ) : (
              <Button
                variant="default"
                onClick={() => handleEditModeChange(true)}
                disabled={!canUpdateSite}
                className="gap-2"
              >
                <UserRoundPen className="h-4 w-4" />
                Modifier le chantier
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Read-only meta */}
      {!isEditMode && (
        <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
          <Building2 className="h-3.5 w-3.5" />
          Chantier #{site.id}
        </p>
      )}
    </div>
  );
}
