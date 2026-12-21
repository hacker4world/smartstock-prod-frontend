import { useRef } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import { StatusBanner } from "@/components/reusables/status-banner";
import { CustomSelect } from "@/components/reusables/CustomSelect";
import { useCreatePurchaseRequest } from "@/hooks/purchase-requests/useCreatePurchaseRequest";
import {
  ArrowLeft,
  Boxes,
  Calendar,
  Info,
  Loader2,
  MessageSquare,
  Package,
  PackagePlus,
  Plus,
  Trash2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { FieldErrors } from "react-hook-form";
import type { CreatePurchaseRequestFormData } from "@/models/form-validations/purchaseRequest.schema";
import {
  ProductFormActions,
  ProductFormSection as FormSection,
  ProductSummaryCard,
  ProductSummaryRow as SummaryRow,
} from "@/components/reusables/ProductFormLayout";

export function CreatePurchaseRequestPage() {
  const navigate = useNavigate();
  const productsSectionRef = useRef<HTMLDivElement>(null);

  const {
    form,
    productOptions,
    loadingProducts,
    productsError,
    hasMoreProducts,
    loadingMoreProducts,
    handleProductOpen,
    handleProductSearch,
    handleProductLoadMore,
    purchaseRequestItems,
    addItem,
    removeItem,
    updateItem,
    isLoading,
    error,
    onSubmit,
    reset,
    productsValidationErrors,
  } = useCreatePurchaseRequest(() =>
    navigate("/purchase-requests/pending"),
  );

  const handleCancel = () => {
    reset();
    navigate("/purchase-requests/pending");
  };

  const handleInvalidSubmit = (
    errors: FieldErrors<CreatePurchaseRequestFormData>,
  ) => {
    if (errors.purchaseRequestItems) {
      productsSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  };

  const handleSubmit = () => {
    form.handleSubmit(onSubmit, handleInvalidSubmit)();
  };

  const watchedDate = form.watch("date");

  const selectedProductsCount = purchaseRequestItems.filter(
    (item) => Number(item.productId) > 0,
  ).length;
  const totalQuantity = purchaseRequestItems.reduce(
    (sum, item) => sum + (Number(item.desiredStock) || 0),
    0,
  );

  const getItemFieldErrors = (index: number): Record<string, string> => {
    const merged: Record<string, string> = {};
    const rhfItems = form.formState.errors.purchaseRequestItems as
      | Array<Record<string, { message?: string } | undefined>>
      | undefined;
    const rhfItem = Array.isArray(rhfItems) ? rhfItems[index] : undefined;
    if (rhfItem) {
      for (const [key, value] of Object.entries(rhfItem)) {
        if (value?.message) merged[key] = value.message;
      }
    }
    return { ...merged, ...(productsValidationErrors[index] ?? {}) };
  };

  const hasProductErrors =
    Object.keys(productsValidationErrors).length > 0 ||
    Boolean(form.formState.errors.purchaseRequestItems);

  return (
    <DashboardLayout>
      <div className="w-full">
        {/* ── Page header ───────────────────────────────────── */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
              <PackagePlus className="h-6 w-6" />
            </div>
            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Demandes d’achat / Nouvelle demande
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-foreground">
                Ajouter une nouvelle demande d’achat
              </h1>
              <p className="mt-1 max-w-2xl text-muted-foreground">
                Renseignez la date, les produits souhaités et les quantités à
                acheter.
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
            Retour aux demandes d’achat
          </Button>
        </div>

        <Form {...form}>
          <form onSubmit={(e) => e.preventDefault()}>
            {error && (
              <div className="mb-6">
                <StatusBanner
                  variant="danger"
                  title="Erreur de création de la demande d’achat"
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
                  description="Indiquez la date de la demande d’achat et une observation éventuelle."
                >
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="date"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                            Date
                            <span className="text-destructive">*</span>
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="date"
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
                      name="observation"
                      render={({ field }) => (
                        <FormItem className="md:col-span-2">
                          <FormLabel className="flex items-center gap-2">
                            <MessageSquare className="h-3.5 w-3.5 text-muted-foreground" />
                            Observation
                          </FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Entrez une observation (optionnel)"
                              disabled={isLoading}
                              rows={3}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </FormSection>

                {/* 2. Products */}
                <div ref={productsSectionRef} className="scroll-mt-6">
                  <FormSection
                    step="02"
                    icon={<Boxes className="h-5 w-5" />}
                    title="Produits"
                    description="Sélectionnez les produits à acheter et précisez le stock souhaité pour chacun."
                  >
                    <div className="space-y-4">
                      {hasProductErrors && (
                        <StatusBanner
                          variant="danger"
                          title="Vérifiez les produits"
                          description="Certaines informations des produits sont manquantes ou invalides."
                        />
                      )}

                      {purchaseRequestItems.map((item, index) => {
                        const itemErrors = getItemFieldErrors(index);

                        return (
                          <div
                            key={index}
                            className="space-y-4 rounded-xl border border-border/70 bg-background p-4 shadow-sm"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-2.5">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                  <Package className="h-4 w-4" />
                                </div>
                                <div>
                                  <p className="text-sm font-semibold text-foreground">
                                    Produit {index + 1}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    Sélectionnez le produit et le stock
                                    souhaité.
                                  </p>
                                </div>
                              </div>

                              {purchaseRequestItems.length > 1 && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => removeItem(index)}
                                  disabled={isLoading}
                                  className="h-8 w-8 p-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                >
                                  <span className="sr-only">
                                    Supprimer le produit
                                  </span>
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                              {/* Product select */}
                              <div className="sm:col-span-2">
                                <Label className="flex items-center gap-2 text-xs">
                                  <Package className="h-3.5 w-3.5 text-muted-foreground" />
                                  Produit
                                  <span className="text-destructive">*</span>
                                </Label>
                                <div className="mt-1">
                                  <CustomSelect
                                    options={productOptions}
                                    value={item.productId || ""}
                                    onValueChange={(value) =>
                                      updateItem(
                                        index,
                                        "productId",
                                        Number(value),
                                      )
                                    }
                                    onOpen={handleProductOpen}
                                    onSearch={handleProductSearch}
                                    hasMore={hasMoreProducts}
                                    isLoadingMore={loadingMoreProducts}
                                    isLoading={loadingProducts}
                                    error={productsError}
                                    onLoadMore={handleProductLoadMore}
                                    placeholder={
                                      loadingProducts
                                        ? "Chargement des produits..."
                                        : "Sélectionner un produit"
                                    }
                                    searchable
                                    disabled={isLoading}
                                    className="h-11"
                                  />
                                </div>
                                {itemErrors.productId && (
                                  <p className="mt-1 text-xs font-medium text-destructive">
                                    {itemErrors.productId}
                                  </p>
                                )}
                              </div>

                              {/* Desired stock */}
                              <div>
                                <Label className="flex items-center gap-2 text-xs">
                                  <Boxes className="h-3.5 w-3.5 text-muted-foreground" />
                                  Stock souhaité
                                  <span className="text-destructive">*</span>
                                </Label>
                                <Input
                                  type="number"
                                  min="1"
                                  step="1"
                                  inputMode="numeric"
                                  placeholder="0"
                                  value={item.desiredStock}
                                  onChange={(e) => {
                                    const value = e.target.value;
                                    if (/^\d*$/.test(value)) {
                                      updateItem(
                                        index,
                                        "desiredStock",
                                        value,
                                      );
                                    }
                                  }}
                                  onKeyDown={(e) => {
                                    if (
                                      e.key === "." ||
                                      e.key === "," ||
                                      e.key === "e" ||
                                      e.key === "E" ||
                                      e.key === "+" ||
                                      e.key === "-"
                                    ) {
                                      e.preventDefault();
                                    }
                                  }}
                                  disabled={isLoading}
                                  className="mt-1 h-11"
                                />
                                {itemErrors.desiredStock && (
                                  <p className="mt-1 text-xs font-medium text-destructive">
                                    {itemErrors.desiredStock}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}

                      {/* Add product button */}
                      <Button
                        type="button"
                        variant="outline"
                        onClick={addItem}
                        disabled={isLoading}
                        className="w-full gap-2 border-dashed"
                      >
                        <Plus className="h-4 w-4" />
                        Ajouter un produit
                      </Button>
                    </div>
                  </FormSection>
                </div>

                {/* Actions */}
                <ProductFormActions note="La date et au moins un produit avec un stock souhaité sont obligatoires.">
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
                    onClick={handleSubmit}
                    disabled={isLoading}
                    className="h-11 gap-2 px-6 shadow-sm"
                  >
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                    Créer la demande d’achat
                  </Button>
                </ProductFormActions>
              </div>

              {/* ── Summary sidebar ─────────────────────────── */}
              <aside className="lg:sticky lg:top-6">
                <ProductSummaryCard>
                  <SummaryRow
                    icon={<Calendar className="h-3.5 w-3.5" />}
                    label="Date"
                    value={watchedDate}
                    placeholder="Non renseignée"
                  />
                  <SummaryRow
                    icon={<Package className="h-3.5 w-3.5" />}
                    label="Produits"
                    value={
                      selectedProductsCount > 0
                        ? String(selectedProductsCount)
                        : ""
                    }
                    placeholder="Aucun produit"
                  />
                  <SummaryRow
                    icon={<Boxes className="h-3.5 w-3.5" />}
                    label="Stock souhaité total"
                    value={
                      totalQuantity > 0
                        ? `${totalQuantity} unité${totalQuantity > 1 ? "s" : ""}`
                        : ""
                    }
                    placeholder="Aucune quantité"
                  />
                </ProductSummaryCard>

                <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3.5 text-sm text-primary">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                  <p className="text-xs leading-relaxed text-foreground/80">
                    La demande d’achat sera créée avec le statut « En attente ».
                    Elle pourra être confirmée depuis la page des demandes
                    d’achat en attente.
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
