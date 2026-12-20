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
import { useCreateImport } from "@/hooks/pending-imports/useCreateImport";
import {
  ArrowLeft,
  Boxes,
  Calendar,
  Coins,
  Factory,
  FileText,
  Info,
  Loader2,
  MessageSquare,
  Package,
  PackagePlus,
  Plus,
  Trash2,
  Upload,
  User,
  Warehouse,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  ProductFormActions,
  ProductFormSection as FormSection,
  ProductSummaryCard,
  ProductSummaryRow as SummaryRow,
} from "@/components/reusables/ProductFormLayout";

function formatPrice(value: number): string {
  const safe = Number(value ?? 0);
  if (!Number.isFinite(safe)) return "0,00 DT";
  return `${safe.toLocaleString("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} DT`;
}

export function CreateImportPage() {
  const navigate = useNavigate();
  const productsSectionRef = useRef<HTMLDivElement>(null);

  const {
    form,
    supplierOptions,
    loadingSuppliers,
    suppliersError,
    hasMoreSuppliers,
    loadingMoreSuppliers,
    handleSupplierOpen,
    handleSupplierSearch,
    handleSupplierLoadMore,
    manufacturerOptions,
    loadingManufacturers,
    manufacturersError,
    hasMoreManufacturers,
    loadingMoreManufacturers,
    handleManufacturerOpen,
    handleManufacturerSearch,
    handleManufacturerLoadMore,
    productOptions,
    loadingProducts,
    productsError,
    hasMoreProducts,
    loadingMoreProducts,
    handleProductOpen,
    handleProductSearch,
    handleProductLoadMore,
    importItems,
    getWarehouseOptionsForProduct,
    addItem,
    removeItem,
    updateItem,
    updateWarehouseStock,
    bonDeCommandeFile,
    bonDeLivraisonFile,
    setBonDeCommandeFile,
    setBonDeLivraisonFile,
    isLoading,
    onSubmit,
    validateItems,
    reset,
    productsValidationErrors,
    error,
    documentsError,
  } = useCreateImport(() => navigate("/imports/pending"));

  const handleCancel = () => {
    reset();
    navigate("/imports/pending");
  };

  const handleSubmit = () => {
    if (!validateItems()) {
      productsSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
      return;
    }
    form.handleSubmit(onSubmit)();
  };

  const watchedDate = form.watch("date");
  const watchedSupplierId = form.watch("supplierId");
  const watchedManufacturerId = form.watch("manufacturerId");

  const resolveLabel = (
    options: { value: string | number; label: string }[],
    value?: number,
  ) => {
    if (!value) return "";
    return (
      options.find((option) => String(option.value) === String(value))?.label ??
      `#${value}`
    );
  };

  const selectedSupplierLabel = resolveLabel(supplierOptions, watchedSupplierId);
  const selectedManufacturerLabel = resolveLabel(
    manufacturerOptions,
    watchedManufacturerId,
  );

  const selectedProductsCount = importItems.filter(
    (item) => Number(item.productId) > 0,
  ).length;
  const totalQuantity = importItems.reduce(
    (sum, item) =>
      sum +
      item.warehouseStocks.reduce(
        (itemSum, entry) => itemSum + (Number(entry.enteredStock) || 0),
        0,
      ),
    0,
  );
  const totalAmount = importItems.reduce((sum, item) => {
    const itemQuantity = item.warehouseStocks.reduce(
      (itemSum, entry) => itemSum + (Number(entry.enteredStock) || 0),
      0,
    );
    return sum + itemQuantity * (Number(item.unitPrice) || 0);
  }, 0);

  const hasProductErrors = Object.keys(productsValidationErrors).length > 0;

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
                Entrées / Nouvelle entrée
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-foreground">
                Ajouter une nouvelle entrée
              </h1>
              <p className="mt-1 max-w-2xl text-muted-foreground">
                Renseignez les informations de l'entrée, répartissez les
                quantités reçues par dépôt et joignez les documents.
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
            Retour aux entrées
          </Button>
        </div>

        <Form {...form}>
          <form onSubmit={(e) => e.preventDefault()}>
            {/* Global error banner */}
            {error && (
              <div className="mb-6">
                <StatusBanner
                  variant="danger"
                  title="Erreur de création de l'entrée"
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
                  description="Identifiez la date de l'entrée, le fournisseur et le fabricant."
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
                      name="supplierId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <User className="h-3.5 w-3.5 text-muted-foreground" />
                            Fournisseur
                          </FormLabel>
                          <FormControl>
                            <CustomSelect
                              options={supplierOptions}
                              value={field.value || ""}
                              onValueChange={(value) =>
                                field.onChange(Number(value))
                              }
                              onOpen={handleSupplierOpen}
                              onSearch={handleSupplierSearch}
                              hasMore={hasMoreSuppliers}
                              isLoadingMore={loadingMoreSuppliers}
                              isLoading={loadingSuppliers}
                              error={suppliersError}
                              onLoadMore={handleSupplierLoadMore}
                              placeholder={
                                loadingSuppliers
                                  ? "Chargement des fournisseurs..."
                                  : "Sélectionner un fournisseur"
                              }
                              searchable
                              disabled={isLoading}
                              className="h-11"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="manufacturerId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <Factory className="h-3.5 w-3.5 text-muted-foreground" />
                            Fabricant
                          </FormLabel>
                          <FormControl>
                            <CustomSelect
                              options={manufacturerOptions}
                              value={field.value || ""}
                              onValueChange={(value) =>
                                field.onChange(Number(value))
                              }
                              onOpen={handleManufacturerOpen}
                              onSearch={handleManufacturerSearch}
                              hasMore={hasMoreManufacturers}
                              isLoadingMore={loadingMoreManufacturers}
                              isLoading={loadingManufacturers}
                              error={manufacturersError}
                              onLoadMore={handleManufacturerLoadMore}
                              placeholder={
                                loadingManufacturers
                                  ? "Chargement des fabricants..."
                                  : "Sélectionner un fabricant"
                              }
                              searchable
                              disabled={isLoading}
                              className="h-11"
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
                    description="Sélectionnez les produits reçus et répartissez la quantité entrée par dépôt."
                  >
                    <div className="space-y-4">
                      {hasProductErrors && (
                        <StatusBanner
                          variant="danger"
                          title="Vérifiez les produits"
                          description="Certaines informations des produits sont manquantes ou invalides."
                        />
                      )}

                      {importItems.map((item, index) => {
                        const warehouseOptions = getWarehouseOptionsForProduct(
                          item.productId,
                        );
                        const itemTotal = item.warehouseStocks.reduce(
                          (sum, entry) =>
                            sum + (Number(entry.enteredStock) || 0),
                          0,
                        );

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
                                    Sélectionnez le produit et la quantité
                                    reçue par dépôt.
                                  </p>
                                </div>
                              </div>

                              {importItems.length > 1 && (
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
                                {productsValidationErrors[index]?.productId && (
                                  <p className="mt-1 text-xs font-medium text-destructive">
                                    {
                                      productsValidationErrors[index].productId
                                    }
                                  </p>
                                )}
                              </div>

                              {/* Unit price */}
                              <div>
                                <Label className="flex items-center gap-2 text-xs">
                                  <Coins className="h-3.5 w-3.5 text-muted-foreground" />
                                  Prix unitaire (TND)
                                </Label>
                                <Input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  placeholder="0.00"
                                  value={item.unitPrice}
                                  onChange={(e) =>
                                    updateItem(
                                      index,
                                      "unitPrice",
                                      e.target.value,
                                    )
                                  }
                                  disabled={isLoading}
                                  className="mt-1 h-11"
                                />
                                {productsValidationErrors[index]?.unitPrice && (
                                  <p className="mt-1 text-xs font-medium text-destructive">
                                    {
                                      productsValidationErrors[index].unitPrice
                                    }
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Per-warehouse entered stock */}
                            <div className="rounded-lg border border-border/70 bg-muted/30 p-3">
                              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                                  <Warehouse className="h-3.5 w-3.5 text-primary" />
                                  Stock par dépôt
                                </p>
                                {item.productId > 0 && (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                                    {itemTotal} unité
                                    {itemTotal > 1 ? "s" : ""} saisie
                                    {itemTotal > 1 ? "s" : ""}
                                  </span>
                                )}
                              </div>

                              {!item.productId ? (
                                <p className="text-xs text-muted-foreground">
                                  Sélectionnez un produit pour saisir le stock
                                  par dépôt.
                                </p>
                              ) : item.warehouseStocks.length === 0 ? (
                                <p className="text-xs text-muted-foreground">
                                  Aucun dépôt associé à ce produit.
                                </p>
                              ) : (
                                <div className="space-y-2">
                                  {item.warehouseStocks.map(
                                    (entry, warehouseIndex) => {
                                      const warehouseOption =
                                        warehouseOptions.find(
                                          (option) =>
                                            Number(option.value) ===
                                            Number(entry.warehouseId),
                                        );
                                      const errorKey = `warehouseStocks.${warehouseIndex}.enteredStock`;

                                      return (
                                        <div
                                          key={`${entry.warehouseId}-${warehouseIndex}`}
                                          className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_180px] sm:items-start"
                                        >
                                          <div className="flex min-h-11 items-center justify-between gap-2 rounded-lg border border-border/70 bg-background px-3 py-2">
                                            <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                                              <Warehouse className="h-4 w-4 text-primary" />
                                              {warehouseOption?.label ??
                                                `Dépôt #${entry.warehouseId}`}
                                            </span>
                                            {warehouseOption?.description && (
                                              <span className="text-xs text-muted-foreground">
                                                {warehouseOption.description}
                                              </span>
                                            )}
                                          </div>
                                          <div>
                                            <Input
                                              type="number"
                                              min="0"
                                              step="1"
                                              inputMode="numeric"
                                              placeholder="Stock entré"
                                              value={entry.enteredStock}
                                              onChange={(e) => {
                                                const value = e.target.value;
                                                if (/^\d*$/.test(value)) {
                                                  updateWarehouseStock(
                                                    index,
                                                    warehouseIndex,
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
                                              className="h-11"
                                            />
                                            {productsValidationErrors[index]?.[
                                              errorKey
                                            ] && (
                                              <p className="mt-1 text-xs font-medium text-destructive">
                                                {
                                                  productsValidationErrors[
                                                    index
                                                  ][errorKey]
                                                }
                                              </p>
                                            )}
                                          </div>
                                        </div>
                                      );
                                    },
                                  )}
                                </div>
                              )}

                              {productsValidationErrors[index]
                                ?.warehouseStocks && (
                                <p className="mt-1 text-xs font-medium text-destructive">
                                  {
                                    productsValidationErrors[index]
                                      .warehouseStocks
                                  }
                                </p>
                              )}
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

                {/* 3. Documents */}
                <FormSection
                  step="03"
                  icon={<FileText className="h-5 w-5" />}
                  title="Documents"
                  description="Joignez le bon de commande et le bon de livraison de l'entrée (tous deux obligatoires)."
                >
                  <div className="space-y-4">
                    {documentsError && (
                      <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3">
                        <p className="text-sm font-medium text-destructive">
                          {documentsError}
                        </p>
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {/* Bon de commande */}
                      <div
                        className={`space-y-2 rounded-lg border bg-background p-4 ${
                          documentsError && !bonDeCommandeFile
                            ? "border-destructive/50"
                            : "border-border/70"
                        }`}
                      >
                        <Label className="flex items-center gap-2">
                          <Upload className="h-3.5 w-3.5 text-muted-foreground" />
                          Bon de commande
                          <span className="text-destructive">*</span>
                        </Label>
                        <Input
                          type="file"
                          accept=".pdf"
                          onChange={(e) =>
                            setBonDeCommandeFile(e.target.files?.[0] ?? null)
                          }
                          disabled={isLoading}
                          className="h-11 flex-1"
                        />
                        {bonDeCommandeFile ? (
                          <p className="truncate text-xs text-muted-foreground">
                            Fichier sélectionné : {bonDeCommandeFile.name}
                          </p>
                        ) : (
                          documentsError && (
                            <p className="text-xs font-medium text-destructive">
                              Le bon de commande est requis.
                            </p>
                          )
                        )}
                      </div>

                      {/* Bon de livraison */}
                      <div
                        className={`space-y-2 rounded-lg border bg-background p-4 ${
                          documentsError && !bonDeLivraisonFile
                            ? "border-destructive/50"
                            : "border-border/70"
                        }`}
                      >
                        <Label className="flex items-center gap-2">
                          <Upload className="h-3.5 w-3.5 text-muted-foreground" />
                          Bon de livraison
                          <span className="text-destructive">*</span>
                        </Label>
                        <Input
                          type="file"
                          accept=".pdf"
                          onChange={(e) =>
                            setBonDeLivraisonFile(e.target.files?.[0] ?? null)
                          }
                          disabled={isLoading}
                          className="h-11 flex-1"
                        />
                        {bonDeLivraisonFile ? (
                          <p className="truncate text-xs text-muted-foreground">
                            Fichier sélectionné : {bonDeLivraisonFile.name}
                          </p>
                        ) : (
                          documentsError && (
                            <p className="text-xs font-medium text-destructive">
                              Le bon de livraison est requis.
                            </p>
                          )
                        )}
                      </div>
                    </div>

                    <div className="flex items-start gap-2 rounded-lg border border-border/70 bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground">
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                      <p>
                        Le bon de commande et le bon de livraison sont tous deux
                        obligatoires pour créer l'entrée.
                      </p>
                    </div>
                  </div>
                </FormSection>

                {/* Actions */}
                <ProductFormActions note="Tous les champs ainsi que les deux documents sont obligatoires.">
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
                    Créer l'entrée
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
                    icon={<User className="h-3.5 w-3.5" />}
                    label="Fournisseur"
                    value={selectedSupplierLabel}
                    placeholder="Non renseigné"
                  />
                  <SummaryRow
                    icon={<Factory className="h-3.5 w-3.5" />}
                    label="Fabricant"
                    value={selectedManufacturerLabel}
                    placeholder="Non renseigné"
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
                    label="Quantité totale"
                    value={
                      totalQuantity > 0
                        ? `${totalQuantity} unité${totalQuantity > 1 ? "s" : ""}`
                        : ""
                    }
                    placeholder="Aucune quantité"
                  />
                  <SummaryRow
                    icon={<Coins className="h-3.5 w-3.5" />}
                    label="Montant estimé"
                    value={totalAmount > 0 ? formatPrice(totalAmount) : ""}
                    placeholder="0,00 DT"
                  />
                </ProductSummaryCard>

                <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3.5 text-sm text-primary">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                  <p className="text-xs leading-relaxed text-foreground/80">
                    Le stock saisi pour chaque dépôt sera ajouté au stock du
                    produit dès la confirmation de l'entrée.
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
