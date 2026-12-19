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
import { CustomSelect } from "@/components/reusables/CustomSelect";
import { StatusBanner } from "@/components/reusables/status-banner";
import { WarehouseMultiSelect } from "@/components/reusables/WarehouseMultiSelect";
import { useCreateProduct } from "@/hooks/articles/useCreateProduct";
import {
  ArrowLeft,
  Building2,
  ClipboardList,
  Info,
  Layers,
  Loader2,
  Package,
  Percent,
  Plus,
  Ruler,
  Tag,
  Warehouse,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  ProductFormActions,
  ProductFormSection as FormSection,
  ProductSummaryCard,
  ProductSummaryRow as SummaryRow,
} from "@/components/reusables/ProductFormLayout";

export function CreateProductPage() {
  const navigate = useNavigate();

  const {
    form,
    isLoading,
    error,
    unitOptions,
    warehouseOptions,
    categoryOptions,
    tvaOptions,
    loadingUnits,
    loadingWarehouses,
    loadingCategories,
    loadingTvas,
    unitsError,
    warehousesError,
    categoriesError,
    tvasError,
    hasMoreCategories,
    loadingMoreCategories,
    handleCategoryOpen,
    handleCategorySearch,
    handleCategoryLoadMore,
    onSubmit,
    reset,
  } = useCreateProduct(() => {
    navigate("/products");
  });

  const handleCancel = () => {
    reset();
    navigate("/products");
  };

  const watchedName = form.watch("name");
  const watchedStock = form.watch("currentStock");
  const watchedUnitId = form.watch("unitId");
  const watchedCategoryId = form.watch("categoryId");
  const watchedTvaId = form.watch("tvaId");
  const watchedWarehouseIds = form.watch("warehouseIds") ?? [];

  const resolveLabel = (
    options: { value: string | number; label: string }[],
    value?: string,
  ) => {
    if (!value) return "";
    return (
      options.find((option) => String(option.value) === String(value))?.label ??
      ""
    );
  };

  const selectedUnitLabel = resolveLabel(unitOptions, watchedUnitId);
  const selectedCategoryLabel = resolveLabel(categoryOptions, watchedCategoryId);
  const selectedTvaLabel = resolveLabel(tvaOptions, watchedTvaId);

  const selectedWarehouses = warehouseOptions.filter((option) =>
    watchedWarehouseIds.includes(String(option.value)),
  );
  const selectedWarehouseLabel = selectedWarehouses.length
    ? `${selectedWarehouses.length} dépôt${
        selectedWarehouses.length > 1 ? "s" : ""
      } · ${selectedWarehouses.map((w) => w.label).join(", ")}`
    : "";

  return (
    <DashboardLayout>
      <div className="w-full">
        {/* ── Page header ───────────────────────────────────── */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
              <Package className="h-6 w-6" />
            </div>
            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Produits / Nouveau produit
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-foreground">
                Ajouter un produit
              </h1>
              <p className="mt-1 max-w-2xl text-muted-foreground">
                Renseignez les informations du nouveau produit et associez-le à
                un ou plusieurs dépôts.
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
            Retour aux produits
          </Button>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            {/* Global error banner */}
            {error && (
              <div className="mb-6">
                <StatusBanner
                  variant="danger"
                  title={"Erreur de création du produit"}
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
                  icon={<Package className="h-5 w-5" />}
                  title="Informations générales"
                  description="Identifiez le produit et définissez son seuil d'alerte de stock."
                >
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem className="md:col-span-2">
                          <FormLabel className="flex items-center gap-2">
                            <Package className="h-3.5 w-3.5 text-muted-foreground" />
                            Nom du produit
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Entrez le nom du produit"
                              disabled={isLoading}
                              className="h-11"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-1 gap-5 md:col-span-2 md:grid-cols-2">
                      <FormField
                        control={form.control}
                        name="currentStock"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center gap-2">
                              <ClipboardList className="h-3.5 w-3.5 text-muted-foreground" />
                              Stock minimum
                            </FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                placeholder="0"
                                disabled={isLoading}
                                className="h-11"
                                {...field}
                              />
                            </FormControl>
                            <p className="text-xs text-muted-foreground">
                              Quantité minimale avant déclenchement d'une alerte
                              de réapprovisionnement.
                            </p>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="tvaId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center gap-2">
                              <Percent className="h-3.5 w-3.5 text-muted-foreground" />
                              TVA
                            </FormLabel>
                            <FormControl>
                              <CustomSelect
                                options={tvaOptions}
                                value={field.value ? Number(field.value) : ""}
                                onValueChange={(val) =>
                                  field.onChange(String(val))
                                }
                                placeholder={
                                  loadingTvas
                                    ? "Chargement des TVA..."
                                    : "Sélectionner une TVA"
                                }
                                searchable={false}
                                disabled={isLoading || loadingTvas}
                                className="h-11"
                              />
                            </FormControl>
                            {tvasError && (
                              <p className="text-sm text-destructive">
                                {tvasError}
                              </p>
                            )}
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </FormSection>

                {/* 2. Classification */}
                <FormSection
                  step="02"
                  icon={<Tag className="h-5 w-5" />}
                  title="Classification"
                  description="Choisissez l'unité de mesure et la catégorie du produit."
                >
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="unitId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <Ruler className="h-3.5 w-3.5 text-muted-foreground" />
                            Unité
                          </FormLabel>
                          <FormControl>
                            <CustomSelect
                              options={unitOptions}
                              value={field.value ? Number(field.value) : ""}
                              onValueChange={(val) =>
                                field.onChange(String(val))
                              }
                              placeholder={
                                loadingUnits
                                  ? "Chargement des unités..."
                                  : "Sélectionner une unité"
                              }
                              searchable={false}
                              disabled={isLoading || loadingUnits}
                              className="h-11"
                            />
                          </FormControl>
                          {unitsError && (
                            <p className="text-sm text-destructive">
                              {unitsError}
                            </p>
                          )}
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="categoryId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                            Catégorie
                          </FormLabel>
                          <FormControl>
                            <CustomSelect
                              options={categoryOptions}
                              value={field.value ? Number(field.value) : ""}
                              onValueChange={(val) =>
                                field.onChange(String(val))
                              }
                              onOpen={handleCategoryOpen}
                              onSearch={handleCategorySearch}
                              hasMore={hasMoreCategories}
                              isLoadingMore={loadingMoreCategories}
                              isLoading={loadingCategories}
                              error={categoriesError}
                              onLoadMore={handleCategoryLoadMore}
                              placeholder={
                                loadingCategories
                                  ? "Chargement des catégories..."
                                  : "Sélectionner une catégorie"
                              }
                              searchable
                              disabled={isLoading || loadingCategories}
                              className="h-11"
                            />
                          </FormControl>
                          {categoriesError && (
                            <p className="text-sm text-destructive">
                              {categoriesError}
                            </p>
                          )}
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </FormSection>

                {/* 3. Warehouses */}
                <FormSection
                  step="03"
                  icon={<Warehouse className="h-5 w-5" />}
                  title="Dépôts associés"
                  description="Recherchez et sélectionnez les dépôts où ce produit sera disponible."
                >
                  <FormField
                    control={form.control}
                    name="warehouseIds"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center justify-between gap-3">
                          <FormLabel className="flex items-center gap-2">
                            <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                            Dépôts
                          </FormLabel>
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-2.5 py-0.5 text-xs font-medium text-primary">
                            <Layers className="h-3 w-3" />
                            {(field.value ?? []).length} sélectionné
                            {(field.value ?? []).length > 1 ? "s" : ""}
                          </span>
                        </div>
                        <FormControl>
                          <WarehouseMultiSelect
                            options={warehouseOptions}
                            value={field.value ?? []}
                            onChange={field.onChange}
                            loading={loadingWarehouses}
                            error={warehousesError}
                            disabled={isLoading || loadingWarehouses}
                          />
                        </FormControl>
                        <div className="flex items-start gap-2 rounded-lg border border-border/70 bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground">
                          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                          <p>
                            Chaque dépôt sélectionné sera associé au produit
                            avec un stock initial de 0. Le stock pourra être
                            ajusté ensuite via les entrées.
                          </p>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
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
                    Ajouter le produit
                  </Button>
                </ProductFormActions>
              </div>

              {/* ── Summary sidebar ─────────────────────────── */}
              <aside className="lg:sticky lg:top-6">
                <ProductSummaryCard>
                  <SummaryRow
                    icon={<Package className="h-3.5 w-3.5" />}
                    label="Nom"
                    value={watchedName?.trim()}
                    placeholder="Non renseigné"
                  />
                  <SummaryRow
                    icon={<ClipboardList className="h-3.5 w-3.5" />}
                    label="Stock minimum"
                    value={watchedStock ? String(watchedStock) : ""}
                    placeholder="Non renseigné"
                  />
                  <SummaryRow
                    icon={<Percent className="h-3.5 w-3.5" />}
                    label="TVA"
                    value={selectedTvaLabel}
                    placeholder="Non renseignée"
                  />
                  <SummaryRow
                    icon={<Ruler className="h-3.5 w-3.5" />}
                    label="Unité"
                    value={selectedUnitLabel}
                    placeholder="Non renseignée"
                  />
                  <SummaryRow
                    icon={<Tag className="h-3.5 w-3.5" />}
                    label="Catégorie"
                    value={selectedCategoryLabel}
                    placeholder="Non renseignée"
                  />
                  <SummaryRow
                    icon={<Building2 className="h-3.5 w-3.5" />}
                    label="Dépôts"
                    value={selectedWarehouseLabel}
                    placeholder="Aucun dépôt"
                  />
                </ProductSummaryCard>

                <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3.5 text-sm text-primary">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                  <p className="text-xs leading-relaxed text-foreground/80">
                    Le produit sera créé avec un stock global de 0 dans chaque
                    dépôt sélectionné.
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
