import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { AddressModeInput } from "@/components/reusables/AddressModeInput";
import { MultiSelect } from "@/components/reusables/MultiSelect";
import { StatusBanner } from "@/components/reusables/status-banner";
import {
  ProductFormActions,
  ProductFormSection as FormSection,
  ProductSummaryCard,
  ProductSummaryRow as SummaryRow,
} from "@/components/reusables/ProductFormLayout";
import { useCreateSite } from "@/hooks/sites/useCreateSite";
import {
  ArrowLeft,
  Building2,
  HardHat,
  Info,
  Loader2,
  MapPin,
  Plus,
  Users,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

export function CreateSitePage() {
  const navigate = useNavigate();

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
    reset,
  } = useCreateSite(() => navigate("/sites"));

  const handleCancel = () => {
    reset();
    navigate("/sites");
  };

  const watchedName = form.watch("name");
  const watchedAddress = form.watch("address");
  const watchedManagerIds = form.watch("managerIds") ?? [];
  const watchedLocationType = form.watch("locationType");

  const selectedManagerNames = watchedManagerIds
    .map(
      (managerId) =>
        managerOptions.find(
          (option) => String(option.value) === String(managerId),
        )?.label,
    )
    .filter(Boolean)
    .join(", ");

  return (
    <DashboardLayout>
      <div className="w-full">
        {/* ── Page header ───────────────────────────────────── */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
              <HardHat className="h-6 w-6" />
            </div>
            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Chantiers / Nouveau chantier
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-foreground">
                Ajouter un nouveau chantier
              </h1>
              <p className="mt-1 max-w-2xl text-muted-foreground">
                Renseignez les informations du chantier, ses responsables et
                son adresse pour commencer à suivre ses mouvements.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={handleCancel}
            disabled={isLoading}
            className="h-10 shrink-0 gap-2 border-border shadow-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour aux chantiers
          </Button>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            {/* Global error banner */}
            {error && (
              <div className="mb-6">
                <StatusBanner
                  variant="danger"
                  title="Erreur de création du chantier"
                  description={error}
                />
              </div>
            )}

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
              {/* ── Main form column ────────────────────────── */}
              <div className="space-y-6">
                {/* 1. General information */}
                <FormSection
                  step="01"
                  icon={<Info className="h-5 w-5" />}
                  title="Informations de base"
                  description="Identifiez le chantier et désignez les responsables qui le suivront."
                >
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
                              placeholder="Entrez le nom du chantier"
                              disabled={isLoading}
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
                                field.onChange(values.map((value) => Number(value)))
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
                              disabled={isLoading || loadingManagers}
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
                  </div>
                </FormSection>

                {/* 2. Location */}
                <FormSection
                  step="02"
                  icon={<MapPin className="h-5 w-5" />}
                  title="Localisation"
                  description="Saisissez l'adresse du chantier ou sélectionnez directement ses coordonnées sur la carte."
                >
                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="address"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                            Adresse
                          </FormLabel>
                          <FormControl>
                            <AddressModeInput
                              value={field.value ?? ""}
                              onChange={field.onChange}
                              locationType={watchedLocationType}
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
                              placeholder="Entrez l'adresse du chantier"
                              disabled={isLoading}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex items-start gap-2 rounded-lg border border-border/70 bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground">
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                      <p>
                        Vous pouvez saisir l'adresse manuellement ou utiliser le
                        mode carte pour choisir précisément l'emplacement du
                        chantier.
                      </p>
                    </div>
                  </div>
                </FormSection>

                {/* Actions */}
                <ProductFormActions note="Tous les champs sont obligatoires.">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCancel}
                    disabled={isLoading}
                    className="h-11 px-6"
                  >
                    Annuler
                  </Button>
                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="h-11 gap-2 px-6 shadow-sm"
                  >
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                    Ajouter le chantier
                  </Button>
                </ProductFormActions>
              </div>

              {/* ── Summary sidebar ─────────────────────────── */}
              <aside className="lg:sticky lg:top-6">
                <ProductSummaryCard>
                  <SummaryRow
                    icon={<Building2 className="h-3.5 w-3.5" />}
                    label="Nom"
                    value={watchedName?.trim() ?? ""}
                    placeholder="Non renseigné"
                  />
                  <SummaryRow
                    icon={<Users className="h-3.5 w-3.5" />}
                    label="Responsables"
                    value={selectedManagerNames}
                    placeholder="Non renseignés"
                  />
                  <SummaryRow
                    icon={<MapPin className="h-3.5 w-3.5" />}
                    label="Adresse"
                    value={watchedAddress?.trim() ?? ""}
                    placeholder="Non renseignée"
                  />
                  <SummaryRow
                    icon={<MapPin className="h-3.5 w-3.5" />}
                    label="Mode de localisation"
                    value={
                      watchedLocationType === "map"
                        ? "Sélection sur carte"
                        : "Saisie manuelle"
                    }
                    placeholder="Saisie manuelle"
                  />
                </ProductSummaryCard>

                <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3.5 text-sm text-primary">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                  <p className="text-xs leading-relaxed text-foreground/80">
                    Le chantier sera créé avec le statut « Pas encore commencé ».
                    Vous pourrez ensuite y affecter des tâches et suivre ses
                    mouvements.
                  </p>
                </div>
              </aside>
            </div>
          </form>
        </Form>
      </div>
    </DashboardLayout>
  );
}
