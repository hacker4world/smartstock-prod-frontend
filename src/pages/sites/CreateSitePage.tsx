import { useState } from "react";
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
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AddressModeInput } from "@/components/reusables/AddressModeInput";
import { MultiSelect } from "@/components/reusables/MultiSelect";
import { StatusBanner } from "@/components/reusables/status-banner";
import {
  ProductFormActions,
  ProductFormSection as FormSection,
  ProductSummaryCard,
  ProductSummaryRow as SummaryRow,
} from "@/components/reusables/ProductFormLayout";
import { ProjectStatusBadge } from "@/lib/project-status";
import { useCreateSite } from "@/hooks/sites/useCreateSite";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  FolderKanban,
  HardHat,
  Info,
  Loader2,
  MapPin,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

type CreateSiteTab = "site" | "projects";

export function CreateSitePage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<CreateSiteTab>("site");
  const [projectNameInput, setProjectNameInput] = useState("");
  const [projectNames, setProjectNames] = useState<string[]>([]);
  const [projectError, setProjectError] = useState<string | null>(null);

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
    setProjectNameInput("");
    setProjectNames([]);
    setProjectError(null);
    navigate("/sites");
  };

  const handleAddProject = () => {
    const trimmed = projectNameInput.trim();
    if (!trimmed) {
      setProjectError("Le nom du projet est requis");
      return;
    }
    if (
      projectNames.some(
        (name) => name.toLowerCase() === trimmed.toLowerCase(),
      )
    ) {
      setProjectError("Ce projet a déjà été ajouté");
      return;
    }
    setProjectNames((prev) => [...prev, trimmed]);
    setProjectNameInput("");
    setProjectError(null);
  };

  const handleRemoveProject = (name: string) => {
    setProjectNames((prev) => prev.filter((item) => item !== name));
  };

  const handleSubmit = form.handleSubmit(
    (data) => onSubmit(data, projectNames),
    () => setActiveTab("site"),
  );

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

        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as CreateSiteTab)}
          className="w-full"
        >
          <TabsList className="grid h-auto w-full max-w-xl grid-cols-1 gap-1 rounded-xl bg-muted/70 p-1 sm:grid-cols-2">
            <TabsTrigger
              value="site"
              className="gap-2 rounded-lg py-2 data-[state=active]:bg-card data-[state=active]:shadow-sm"
            >
              <Info className="h-4 w-4" />
              Informations du chantier
            </TabsTrigger>
            <TabsTrigger
              value="projects"
              className="gap-2 rounded-lg py-2 data-[state=active]:bg-card data-[state=active]:shadow-sm"
            >
              <FolderKanban className="h-4 w-4" />
              Projets du chantier
              {projectNames.length > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary/10 px-1.5 text-[11px] font-semibold text-primary">
                  {projectNames.length}
                </span>
              )}
            </TabsTrigger>
          </TabsList>

          <Form {...form}>
            <form onSubmit={handleSubmit}>
              {/* Global error banner */}
              {error && (
                <div className="mb-6 mt-6">
                  <StatusBanner
                    variant="danger"
                    title="Erreur de création du chantier"
                    description={error}
                  />
                </div>
              )}

              <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
                {/* ── Main form column ────────────────────────── */}
                <div className="space-y-6">
                  <TabsContent
                    value="site"
                    className="mt-0 space-y-6 focus-visible:outline-none"
                  >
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
                                    form.setValue(
                                      "long",
                                      coords?.lng ?? null,
                                      {
                                        shouldDirty: true,
                                        shouldValidate: true,
                                      },
                                    );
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
                            Vous pouvez saisir l'adresse manuellement ou
                            utiliser le mode carte pour choisir précisément
                            l'emplacement du chantier.
                          </p>
                        </div>
                      </div>
                    </FormSection>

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
                        type="button"
                        onClick={() => setActiveTab("projects")}
                        disabled={isLoading}
                        className="h-11 gap-2 px-6 shadow-sm"
                      >
                        Suivant : Projets
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </ProductFormActions>
                  </TabsContent>

                  <TabsContent
                    value="projects"
                    className="mt-0 space-y-6 focus-visible:outline-none"
                  >
                    <FormSection
                      step="03"
                      icon={<FolderKanban className="h-5 w-5" />}
                      title="Projets du chantier"
                      description="Ajoutez les projets à rattacher à ce chantier. Ils seront créés en même temps que le chantier."
                    >
                      <div className="space-y-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                          <div className="flex-1 space-y-1.5">
                            <Label
                              htmlFor="new-project-name"
                              className="flex items-center gap-2"
                            >
                              <FolderKanban className="h-3.5 w-3.5 text-muted-foreground" />
                              Nom du projet
                            </Label>
                            <Input
                              id="new-project-name"
                              value={projectNameInput}
                              onChange={(e) => {
                                setProjectNameInput(e.target.value);
                                if (projectError) setProjectError(null);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  handleAddProject();
                                }
                              }}
                              placeholder="Ex : Gros œuvre"
                              disabled={isLoading}
                              className="h-11"
                            />
                            {projectError && (
                              <p className="text-sm font-medium text-destructive">
                                {projectError}
                              </p>
                            )}
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={handleAddProject}
                            disabled={isLoading}
                            className="h-11 gap-2 px-5 sm:mt-7"
                          >
                            <Plus className="h-4 w-4" />
                            Ajouter
                          </Button>
                        </div>

                        {projectNames.length === 0 ? (
                          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 px-6 py-10 text-center">
                            <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                              <FolderKanban className="h-5 w-5" />
                            </div>
                            <p className="text-sm font-medium text-foreground">
                              Aucun projet ajouté
                            </p>
                            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                              Ajoutez un ou plusieurs projets ci-dessus, ou
                              passez cette étape.
                            </p>
                          </div>
                        ) : (
                          <div className="overflow-hidden rounded-xl border border-border">
                            <Table>
                              <TableHeader>
                                <TableRow className="border-b border-border/50 bg-muted/30 hover:bg-muted/30">
                                  <TableHead className="h-10 pl-4 pr-3">
                                    <span className="uppercase text-[11px] tracking-wider">
                                      Projet
                                    </span>
                                  </TableHead>
                                  <TableHead className="h-10 px-3">
                                    <span className="uppercase text-[11px] tracking-wider">
                                      Statut
                                    </span>
                                  </TableHead>
                                  <TableHead className="h-10 px-3 pr-4 text-right">
                                    <span className="uppercase text-[11px] tracking-wider">
                                      Actions
                                    </span>
                                  </TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {projectNames.map((name) => (
                                  <TableRow
                                    key={name}
                                    className="border-b border-border/50 last:border-0"
                                  >
                                    <TableCell className="py-3 pl-4 pr-3">
                                      <div className="flex items-center gap-2.5">
                                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                          <FolderKanban className="h-4 w-4" />
                                        </span>
                                        <span className="font-medium text-foreground">
                                          {name}
                                        </span>
                                      </div>
                                    </TableCell>
                                    <TableCell className="py-3 px-3">
                                      <ProjectStatusBadge status="in_progress" />
                                    </TableCell>
                                    <TableCell className="py-3 px-3 pr-4 text-right">
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() =>
                                          handleRemoveProject(name)
                                        }
                                        disabled={isLoading}
                                        className="h-8 gap-1.5 text-xs text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                        Retirer
                                      </Button>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        )}
                      </div>
                    </FormSection>

                    <ProductFormActions
                      note={
                        projectNames.length > 0
                          ? `${projectNames.length} projet${projectNames.length > 1 ? "s" : ""} sera${projectNames.length > 1 ? "ont" : ""} créé${projectNames.length > 1 ? "s" : ""} avec le chantier.`
                          : "Les projets sont optionnels — vous pourrez aussi les ajouter plus tard."
                      }
                    >
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setActiveTab("site")}
                        disabled={isLoading}
                        className="h-11 gap-2 px-6"
                      >
                        <ArrowLeft className="h-4 w-4" />
                        Précédent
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
                  </TabsContent>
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
                    <SummaryRow
                      icon={<FolderKanban className="h-3.5 w-3.5" />}
                      label="Projets"
                      value={
                        projectNames.length > 0
                          ? `${projectNames.length} projet${projectNames.length > 1 ? "s" : ""}`
                          : ""
                      }
                      placeholder="Aucun projet"
                    />
                  </ProductSummaryCard>

                  <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3.5 text-sm text-primary">
                    <Info className="mt-0.5 h-4 w-4 shrink-0" />
                    <p className="text-xs leading-relaxed text-foreground/80">
                      Le chantier sera créé avec le statut « Pas encore
                      commencé ». Vous pourrez ensuite y affecter des projets,
                      des tâches et suivre ses mouvements.
                    </p>
                  </div>
                </aside>
              </div>
            </form>
          </Form>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
