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
import { MultiSelect } from "@/components/reusables/MultiSelect";
import { SiteModel } from "@/models/Site.model";
import { useSiteDetails } from "@/hooks/sites/useSiteDetails";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";
import { cn } from "@/lib/utils";
import { SiteStatusBadge } from "@/lib/site-status";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { useEffect, useState, type ReactNode } from "react";
import {
  HardHat,
  MapPin,
  User,
  Users,
  UserRoundPen,
  Loader2,
  Building2,
  Flag,
  Info,
  CalendarDays,
  Map,
} from "lucide-react";

interface SiteInformationsTabProps {
  site: SiteModel | null;
  onSuccess?: () => void;
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const parsed = parseISO(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return format(parsed, "dd MMMM yyyy 'à' HH:mm", { locale: fr });
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <span className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
        {icon}
        {label}
      </span>
      <span className="min-w-0 break-words text-right text-sm font-medium text-foreground">
        {value}
      </span>
    </div>
  );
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
    completedAt: null,
    managers: [],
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

  const siteManagerIdsKey = (site?.managers ?? [])
    .map((manager) => manager.id)
    .join(",");

  // Reset form and state when the site becomes available or changes
  useEffect(() => {
    if (site) {
      form.reset({
        name: site.name,
        address: site.address,
        locationType: site.locationType ?? "manual",
        lat: site.lat ?? null,
        long: site.long ?? null,
        managerIds: site.managers.map((manager) => manager.id),
      });
      setError(null);
      setIsEditMode(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    site?.id,
    site?.name,
    site?.address,
    siteManagerIdsKey,
    site?.status,
  ]);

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
        managerIds: site.managers.map((manager) => manager.id),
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
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      {/* ── Card header ─────────────────────────────────── */}
      <div className="flex flex-col gap-3 border-b border-border/70 bg-muted/30 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Informations du chantier
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Consultez et modifiez les informations générales du chantier.
            </p>
          </div>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-foreground shadow-sm">
          <Building2 className="h-3.5 w-3.5 text-primary" />
          Chantier #{site.id}
        </span>
      </div>

      <div className="space-y-6 p-6">
        {/* Edit Mode Toggle (hidden for completed sites) */}
        {!isCompleted && (
          <div
            className={cn(
              "flex items-center justify-between gap-3 rounded-xl border px-4 py-3 transition-colors",
              isEditMode
                ? "border-primary/20 bg-primary/5"
                : "border-border/70 bg-muted/30",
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
                  canEditSite
                    ? "cursor-pointer"
                    : "cursor-not-allowed opacity-70",
                )}
              >
                Mode édition
              </Label>
            </div>
            <span
              className={cn(
                "rounded-full px-2.5 py-1 text-xs font-medium transition-colors",
                isEditMode
                  ? "bg-primary/15 text-primary"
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
              className="space-y-5"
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
                className="space-y-5"
              >
                <div className="rounded-xl border border-border/70 bg-background p-5 shadow-sm">
                  <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Info className="h-4 w-4 text-primary" />
                    Détails du chantier
                  </h3>

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <HardHat className="h-3.5 w-3.5 text-muted-foreground" />
                            Nom du chantier
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Nom du chantier"
                              disabled={isLoading || !canUpdateSite}
                              className="h-11"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="managerIds"
                      render={({ field }) => (
                        <FormItem>
                          <div className="flex items-center justify-between gap-3">
                            <FormLabel className="flex items-center gap-2">
                              <Users className="h-3.5 w-3.5 text-muted-foreground" />
                              Responsables
                            </FormLabel>
                            <span className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/5 px-2 py-0.5 text-[11px] font-medium text-primary">
                              {(field.value ?? []).length} sélectionné
                              {(field.value ?? []).length > 1 ? "s" : ""}
                            </span>
                          </div>
                          <FormControl>
                            <MultiSelect
                              options={managerOptions}
                              values={field.value ?? []}
                              onValuesChange={(values) =>
                                field.onChange(
                                  values.map((value) => Number(value)),
                                )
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
                                  : "Sélectionner un ou plusieurs responsables"
                              }
                              summaryLabel={(count) =>
                                `${count} responsable${count > 1 ? "s" : ""} sélectionné${count > 1 ? "s" : ""}`
                              }
                              searchable
                              disabled={
                                isLoading || loadingManagers || !canUpdateSite
                              }
                              className="h-11"
                            />
                          </FormControl>
                          {managerError && (
                            <p className="mt-1 text-sm font-medium text-destructive">
                              {managerError}
                            </p>
                          )}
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
                            Adresse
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

                    <div className="space-y-2 md:col-span-2">
                      <Label className="flex items-center gap-2">
                        <Flag className="h-3.5 w-3.5 text-muted-foreground" />
                        Statut
                      </Label>
                      <div className="flex h-11 items-center">
                        <SiteStatusBadge
                          status={site.status ?? "not_started"}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </fieldset>
            </form>
          </Form>
        ) : (
          <div className="rounded-xl border border-border/70 bg-background p-5 shadow-sm">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
              <Info className="h-4 w-4 text-primary" />
              Détails du chantier
            </h3>
            <div className="divide-y divide-border/60">
              <DetailRow
                icon={
                  <HardHat className="h-3.5 w-3.5 text-muted-foreground" />
                }
                label="Nom du chantier"
                value={site.name || "Non renseigné"}
              />
              <DetailRow
                icon={<MapPin className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Adresse"
                value={site.address || "Non renseignée"}
              />
              <DetailRow
                icon={<Users className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Responsables"
                value={
                  site.managers.length > 0 ? (
                    <div className="flex flex-wrap justify-end gap-1.5">
                      {site.managers.map((manager) => (
                        <span
                          key={manager.id}
                          className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-muted/50 px-2 py-0.5 text-xs font-medium text-foreground"
                        >
                          <User className="h-3 w-3 shrink-0 text-muted-foreground" />
                          {manager.name}
                        </span>
                      ))}
                    </div>
                  ) : (
                    "Non renseigné"
                  )
                }
              />
              <DetailRow
                icon={<Flag className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Statut"
                value={<SiteStatusBadge status={site.status ?? "not_started"} />}
              />
              <DetailRow
                icon={<Map className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Mode de localisation"
                value={
                  site.locationType === "map"
                    ? "Sélection sur carte"
                    : "Saisie manuelle"
                }
              />
              <DetailRow
                icon={
                  <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />
                }
                label="Créé le"
                value={formatDate(site.createdAt)}
              />
              <DetailRow
                icon={
                  <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />
                }
                label="Dernière modification"
                value={formatDate(site.updatedAt)}
              />
            </div>
          </div>
        )}

        {/* Actions (hidden for completed sites) */}
        {!isCompleted && (
          <div className="flex items-center justify-end gap-2 border-t border-border/70 pt-4">
            {isEditMode && (
              <Button
                variant="outline"
                onClick={handleCancel}
                disabled={isLoading}
                className="h-10"
              >
                Annuler
              </Button>
            )}
            {isEditMode ? (
              <Button
                type="submit"
                form="update-site-form"
                disabled={isLoading || !canUpdateSite}
                className="h-10 gap-2 shadow-sm"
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
                className="h-10 gap-2 shadow-sm"
              >
                <UserRoundPen className="h-4 w-4" />
                Modifier le chantier
              </Button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
