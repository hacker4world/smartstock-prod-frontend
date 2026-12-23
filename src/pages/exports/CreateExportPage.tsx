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
import { Checkbox } from "@/components/ui/checkbox";
import { useCreateExport } from "@/hooks/pending-exports/useCreateExport";
import {
  computeExportLineTotals,
  getProductTvaRate,
} from "@/models/export.model";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  ArrowUpRight,
  Boxes,
  Building2,
  Calendar,
  Coins,
  FileText,
  Info,
  Loader2,
  MapPin,
  MessageSquare,
  Package,
  PackageMinus,
  Plus,
  Trash2,
  Truck,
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

const EXPORT_TYPE_OPTIONS = [
  { value: "to-warehouse", label: "Interne vers dépôt" },
  { value: "to-construction-site", label: "Interne vers chantier" },
  { value: "external", label: "Externe" },
];

function formatPrice(value: number): string {
  const safe = Number(value ?? 0);
  if (!Number.isFinite(safe)) return "0,00 DT";
  return `${safe.toLocaleString("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} DT`;
}

type ProductFieldKey =
  | "productId"
  | "exitedStock"
  | "unitPrice"
  | "warehouseStocks";

export function CreateExportPage() {
  const navigate = useNavigate();
  const productsSectionRef = useRef<HTMLDivElement>(null);

  const {
    form,
    selectedExportType,
    isInternalType,
    warehouseOptions,
    loadingWarehouses,
    warehousesError,
    handleWarehouseSearch,
    siteOptions,
    loadingSites,
    sitesError,
    hasMoreSites,
    loadingMoreSites,
    handleSiteOpen,
    handleSiteSearch,
    handleSiteLoadMore,
    productsById,
    productOptions,
    loadingProducts,
    productsError,
    hasMoreProducts,
    loadingMoreProducts,
    handleProductOpen,
    handleProductSearch,
    handleProductLoadMore,
    exportItems,
    addItem,
    removeItem,
    updateItem,
    updateWarehouseStock,
    isLoading,
    error,
    onSubmit,
    reset,
    productsValidationErrors,
    isExternalType,
    withTransporter,
  } = useCreateExport(() => navigate("/exports/pending"));

  const handleCancel = () => {
    reset();
    navigate("/exports/pending");
  };

  const handleSubmit = () => {
    form.handleSubmit(onSubmit)();
  };

  const watchedDate = form.watch("date");
  const watchedExportType = form.watch("exportType");
  const watchedShippingMethod = form.watch("shippingMethod");
  const watchedFromWarehouseId = form.watch("fromWarehouseId");
  const watchedWarehouseId = form.watch("warehouseId");
  const watchedConstructionSiteId = form.watch("constructionSiteId");
  const watchedEntrepriseName = form.watch("entrepriseName");
  const watchedClientName = form.watch("clientName");

  const resolveLabel = (
    options: { value: string | number; label: string }[],
    value?: string | number | null,
  ) => {
    if (value === undefined || value === null || value === "" || value === 0) {
      return "";
    }
    return (
      options.find((option) => String(option.value) === String(value))?.label ??
      `#${value}`
    );
  };

  const selectedTypeLabel = resolveLabel(
    EXPORT_TYPE_OPTIONS,
    watchedExportType,
  );
  const selectedFromWarehouseLabel = resolveLabel(
    warehouseOptions,
    watchedFromWarehouseId,
  );
  const selectedWarehouseLabel = resolveLabel(
    warehouseOptions,
    watchedWarehouseId,
  );

  // For a depot-to-depot transfer, the same depot cannot be both source and
  // destination; hide the opposite selection from each list.
  const sourceWarehouseOptions = warehouseOptions.filter(
    (option) => String(option.value) !== String(watchedWarehouseId),
  );
  const destinationWarehouseOptions = warehouseOptions.filter(
    (option) => String(option.value) !== String(watchedFromWarehouseId),
  );
  const selectedSiteLabel = resolveLabel(
    siteOptions,
    watchedConstructionSiteId,
  );

  const destinationLabel =
    selectedExportType === "to-warehouse"
      ? selectedWarehouseLabel
      : selectedExportType === "to-construction-site"
        ? selectedSiteLabel
        : selectedExportType === "external"
          ? watchedEntrepriseName?.trim() || watchedClientName?.trim() || ""
          : "";

  const destinationSummary =
    selectedExportType === "to-warehouse"
      ? { icon: <Warehouse className="h-3.5 w-3.5" />, label: "Dépôt" }
      : selectedExportType === "to-construction-site"
        ? { icon: <Building2 className="h-3.5 w-3.5" />, label: "Chantier" }
        : selectedExportType === "external"
          ? { icon: <Building2 className="h-3.5 w-3.5" />, label: "Entreprise" }
          : { icon: <MapPin className="h-3.5 w-3.5" />, label: "Destination" };

  const selectedProductsCount = exportItems.filter(
    (item) => Number(item.productId) > 0,
  ).length;
  const totalQuantity = exportItems.reduce(
    (sum, item) => sum + (Number(item.exitedStock) || 0),
    0,
  );
  const { totalAmountWithoutTva, totalAmountWithTva } = exportItems.reduce(
    (acc, item) => {
      const product = item.productId
        ? productsById[Number(item.productId)]
        : undefined;
      const tvaRate = getProductTvaRate(product);
      const { totalWithoutTva, totalWithTva } = computeExportLineTotals(
        Number(item.exitedStock) || 0,
        Number(item.unitPrice) || 0,
        tvaRate,
      );
      return {
        totalAmountWithoutTva: acc.totalAmountWithoutTva + totalWithoutTva,
        totalAmountWithTva: acc.totalAmountWithTva + totalWithTva,
      };
    },
    { totalAmountWithoutTva: 0, totalAmountWithTva: 0 },
  );

  const formItemsErrors = form.formState.errors.exportItems as unknown as
    | Array<
        Partial<Record<ProductFieldKey, { message?: string }>> | undefined
      >
    | undefined;

  const getProductError = (
    index: number,
    field: ProductFieldKey,
  ): string | undefined => {
    const direct = productsValidationErrors[index]?.[field];
    if (direct) return direct;
    return formItemsErrors?.[index]?.[field]?.message;
  };

  const productErrors = exportItems.map((_, index) => ({
    productId: getProductError(index, "productId"),
    exitedStock: getProductError(index, "exitedStock"),
    unitPrice: getProductError(index, "unitPrice"),
    warehouseStocks: getProductError(index, "warehouseStocks"),
  }));

  const hasProductErrors = productErrors.some(
    (itemErrors) =>
      Boolean(itemErrors.productId) ||
      Boolean(itemErrors.exitedStock) ||
      Boolean(itemErrors.unitPrice) ||
      Boolean(itemErrors.warehouseStocks),
  );

  return (
    <DashboardLayout>
      <div className="w-full">
        {/* ── Page header ───────────────────────────────────── */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
              <PackageMinus className="h-6 w-6" />
            </div>
            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Sorties / Nouvelle sortie
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-foreground">
                Ajouter une nouvelle sortie
              </h1>
              <p className="mt-1 max-w-2xl text-muted-foreground">
                Renseignez les informations de la sortie, sa destination et les
                produits concernés.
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
            Retour aux sorties
          </Button>
        </div>

        <Form {...form}>
          <form onSubmit={(e) => e.preventDefault()}>
            {/* Global error banner */}
            {error && (
              <div className="mb-6">
                <StatusBanner
                  variant="danger"
                  title="Erreur de création de la sortie"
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
                  description="Renseignez la date, le type de sortie et les informations de destination."
                >
                  <div className="space-y-5">
                    {selectedExportType && (
                      <div className="flex items-start gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2.5 text-xs text-muted-foreground">
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                        <p>
                          {selectedExportType === "to-warehouse"
                            ? "Sortie interne vers un dépôt : sélectionnez le dépôt source et le dépôt de destination, puis renseignez le chauffeur. Le stock sera transféré du dépôt source vers le dépôt de destination."
                            : selectedExportType === "to-construction-site"
                              ? "Sortie interne vers un chantier : sélectionnez le chantier de destination, renseignez le chauffeur et précisez les quantités sorties par dépôt pour chaque produit."
                              : "Sortie externe : renseignez les informations du client, de l'entreprise et, si besoin, du chauffeur, puis précisez les quantités sorties par dépôt pour chaque produit."}
                        </p>
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                      {/* Date */}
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

                      {/* Export Type */}
                      <FormField
                        control={form.control}
                        name="exportType"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center gap-2">
                              <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
                              Type de sortie
                              <span className="text-destructive">*</span>
                            </FormLabel>
                            <FormControl>
                              <CustomSelect
                                options={EXPORT_TYPE_OPTIONS}
                                value={field.value ?? ""}
                                onValueChange={field.onChange}
                                placeholder="Sélectionner un type de sortie"
                                disabled={isLoading}
                                className="h-11"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {/* Warehouses — visible when type is to-warehouse */}
                      {selectedExportType === "to-warehouse" && (
                        <>
                          <FormField
                            control={form.control}
                            name="fromWarehouseId"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="flex items-center gap-2">
                                  <Warehouse className="h-3.5 w-3.5 text-muted-foreground" />
                                  Dépôt source
                                  <span className="text-destructive">*</span>
                                </FormLabel>
                                <FormControl>
                                  <CustomSelect
                                    options={sourceWarehouseOptions}
                                    value={field.value || ""}
                                    onValueChange={(value) =>
                                      field.onChange(Number(value))
                                    }
                                    onSearch={handleWarehouseSearch}
                                    isLoading={loadingWarehouses}
                                    error={warehousesError}
                                    placeholder="Sélectionner le dépôt source"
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
                            name="warehouseId"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="flex items-center gap-2">
                                  <Warehouse className="h-3.5 w-3.5 text-muted-foreground" />
                                  Dépôt de destination
                                  <span className="text-destructive">*</span>
                                </FormLabel>
                                <FormControl>
                                  <CustomSelect
                                    options={destinationWarehouseOptions}
                                    value={field.value || ""}
                                    onValueChange={(value) =>
                                      field.onChange(Number(value))
                                    }
                                    onSearch={handleWarehouseSearch}
                                    isLoading={loadingWarehouses}
                                    error={warehousesError}
                                    placeholder="Sélectionner le dépôt de destination"
                                    searchable
                                    disabled={isLoading}
                                    className="h-11"
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </>
                      )}

                      {/* Construction Site — visible when type is to-construction-site */}
                      {selectedExportType === "to-construction-site" && (
                        <FormField
                          control={form.control}
                          name="constructionSiteId"
                          render={({ field }) => (
                            <FormItem className="md:col-span-2">
                              <FormLabel className="flex items-center gap-2">
                                <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                                Chantier
                                <span className="text-destructive">*</span>
                              </FormLabel>
                              <FormControl>
                                <CustomSelect
                                  options={siteOptions}
                                  value={field.value || ""}
                                  onValueChange={(value) =>
                                    field.onChange(Number(value))
                                  }
                                  onOpen={handleSiteOpen}
                                  onSearch={handleSiteSearch}
                                  hasMore={hasMoreSites}
                                  isLoadingMore={loadingMoreSites}
                                  isLoading={loadingSites}
                                  error={sitesError}
                                  onLoadMore={handleSiteLoadMore}
                                  placeholder={
                                    loadingSites
                                      ? "Chargement des chantiers..."
                                      : "Sélectionner un chantier"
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
                      )}

                      {/* Chauffeur fields — visible for internal types */}
                      {isInternalType && (
                        <>
                          <FormField
                            control={form.control}
                            name="transporterName"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="flex items-center gap-2">
                                  <Truck className="h-3.5 w-3.5 text-muted-foreground" />
                                  Nom du chauffeur
                                </FormLabel>
                                <FormControl>
                                  <Input
                                    placeholder="Entrez le nom du chauffeur"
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
                            name="transporterMatricule"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="flex items-center gap-2">
                                  <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                                  Matricule voiture du chauffeur
                                </FormLabel>
                                <FormControl>
                                  <Input
                                    placeholder="Entrez le matricule voiture"
                                    disabled={isLoading}
                                    className="h-11"
                                    {...field}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </>
                      )}

                      {/* External fields — visible when type is external */}
                      {isExternalType && (
                        <>
                          <FormField
                            control={form.control}
                            name="clientName"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="flex items-center gap-2">
                                  <User className="h-3.5 w-3.5 text-muted-foreground" />
                                  Nom du client
                                  <span className="text-destructive">*</span>
                                </FormLabel>
                                <FormControl>
                                  <Input
                                    placeholder="Entrez le nom du client"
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
                            name="entrepriseName"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="flex items-center gap-2">
                                  <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                                  Nom de l'entreprise
                                  <span className="text-destructive">*</span>
                                </FormLabel>
                                <FormControl>
                                  <Input
                                    placeholder="Entrez le nom de l'entreprise"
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
                            name="entrepriseAddress"
                            render={({ field }) => (
                              <FormItem className="md:col-span-2">
                                <FormLabel className="flex items-center gap-2">
                                  <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                                  Adresse de l'entreprise
                                  <span className="text-destructive">*</span>
                                </FormLabel>
                                <FormControl>
                                  <Input
                                    placeholder="Entrez l'adresse de l'entreprise"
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
                            name="matriculeFiscale"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="flex items-center gap-2">
                                  <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                                  Matricule voiture
                                  <span className="text-destructive">*</span>
                                </FormLabel>
                                <FormControl>
                                  <Input
                                    placeholder="Entrez le matricule voiture"
                                    disabled={isLoading}
                                    className="h-11"
                                    {...field}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          {/* Chauffeur toggle */}
                          <FormField
                            control={form.control}
                            name="withTransporter"
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-start gap-3 space-y-0 rounded-xl border border-border/70 bg-muted/30 p-4 md:col-span-2">
                                <FormControl>
                                  <Checkbox
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                    disabled={isLoading}
                                    className="mt-0.5"
                                  />
                                </FormControl>
                                <div className="space-y-1 leading-none">
                                  <FormLabel className="flex cursor-pointer items-center gap-2">
                                    <Truck className="h-3.5 w-3.5 text-muted-foreground" />
                                    Avec chauffeur
                                  </FormLabel>
                                  <p className="text-xs text-muted-foreground">
                                    Cochez si un chauffeur accompagne cette
                                    sortie externe.
                                  </p>
                                </div>
                              </FormItem>
                            )}
                          />

                          {/* Chauffeur fields — visible when checkbox is checked */}
                          {withTransporter && (
                            <>
                              <FormField
                                control={form.control}
                                name="transporterName"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel className="flex items-center gap-2">
                                      <Truck className="h-3.5 w-3.5 text-muted-foreground" />
                                      Nom du chauffeur
                                      <span className="text-destructive">*</span>
                                    </FormLabel>
                                    <FormControl>
                                      <Input
                                        placeholder="Entrez le nom du chauffeur"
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
                                name="transporterMatricule"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel className="flex items-center gap-2">
                                      <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                                      Matricule voiture du chauffeur
                                      <span className="text-destructive">*</span>
                                    </FormLabel>
                                    <FormControl>
                                      <Input
                                        placeholder="Entrez le matricule voiture"
                                        disabled={isLoading}
                                        className="h-11"
                                        {...field}
                                      />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            </>
                          )}
                        </>
                      )}

                      {/* Shipping method (applies to all export types) */}
                      <FormField
                        control={form.control}
                        name="shippingMethod"
                        render={({ field }) => (
                          <FormItem className="md:col-span-2">
                            <FormLabel className="flex items-center gap-2">
                              <Truck className="h-3.5 w-3.5 text-muted-foreground" />
                              Méthode d'expédition
                              <span className="text-destructive">*</span>
                            </FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Ex : Nos propres moyens"
                                disabled={isLoading}
                                className="h-11"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {/* Observation */}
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
                  </div>
                </FormSection>

                {/* 2. Products */}
                <div ref={productsSectionRef} className="scroll-mt-6">
                  <FormSection
                    step="02"
                    icon={<Boxes className="h-5 w-5" />}
                    title="Produits"
                    description="Sélectionnez les produits sortis, indiquez la quantité et le prix unitaire."
                  >
                    <div className="space-y-4">
                      {productsError && (
                        <StatusBanner
                          variant="danger"
                          title="Erreur"
                          description={productsError}
                        />
                      )}

                      {hasProductErrors && (
                        <StatusBanner
                          variant="danger"
                          title="Vérifiez les produits"
                          description="Certaines informations des produits sont manquantes ou invalides."
                        />
                      )}

                      {exportItems.map((item, index) => {
                        const itemErrors = productErrors[index];
                        const hasItemError =
                          Boolean(itemErrors?.productId) ||
                          Boolean(itemErrors?.exitedStock) ||
                          Boolean(itemErrors?.unitPrice) ||
                          Boolean(itemErrors?.warehouseStocks);

                        const selectedProduct = item.productId
                          ? productsById[Number(item.productId)]
                          : undefined;
                        const tvaRate = getProductTvaRate(selectedProduct);
                        const {
                          totalWithoutTva: lineTotalWithoutTva,
                          totalWithTva: lineTotalWithTva,
                        } = computeExportLineTotals(
                          Number(item.exitedStock) || 0,
                          Number(item.unitPrice) || 0,
                          tvaRate,
                        );
                        const stockEntries =
                          selectedProduct?.warehouseStocks ?? [];
                        const isDepotTransfer =
                          selectedExportType === "to-warehouse";
                        const sourceEntry = isDepotTransfer
                          ? stockEntries.find(
                              (entry) =>
                                Number(entry.warehouseId) ===
                                Number(watchedFromWarehouseId),
                            )
                          : undefined;
                        const destinationEntry = isDepotTransfer
                          ? stockEntries.find(
                              (entry) =>
                                Number(entry.warehouseId) ===
                                Number(watchedWarehouseId),
                            )
                          : undefined;
                        const sourceLinked = Boolean(sourceEntry);
                        const destinationLinked = Boolean(destinationEntry);
                        const totalAvailable = stockEntries.length
                          ? stockEntries.reduce(
                              (sum, entry) => sum + Number(entry.stock ?? 0),
                              0,
                            )
                          : Number(selectedProduct?.stock ?? 0);

                        return (
                          <div
                            key={index}
                            className={cn(
                              "space-y-4 rounded-xl border bg-background p-4 shadow-sm",
                              hasItemError
                                ? "border-destructive/50"
                                : "border-border/70",
                            )}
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
                                    Sélectionnez le produit, la quantité sortie
                                    et le prix unitaire.
                                  </p>
                                </div>
                              </div>

                              {exportItems.length > 1 && (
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

                            {/* Product select */}
                            <div>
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
                              {itemErrors?.productId && (
                                <p className="mt-1 text-xs font-medium text-destructive">
                                  {itemErrors.productId}
                                </p>
                              )}

                              {selectedProduct && isDepotTransfer && (
                                <div className="mt-2 space-y-1 rounded-lg border border-border/70 bg-muted/30 px-3 py-2 text-xs">
                                  {watchedFromWarehouseId ? (
                                    sourceLinked ? (
                                      <p className="text-muted-foreground">
                                        Stock dans le dépôt source{" "}
                                        <span className="font-medium text-foreground">
                                          {selectedFromWarehouseLabel}
                                        </span>{" "}
                                        :{" "}
                                        <span className="font-semibold text-foreground">
                                          {Number(sourceEntry?.stock ?? 0)}
                                        </span>
                                      </p>
                                    ) : (
                                      <p className="font-medium text-destructive">
                                        Ce produit n'est pas associé au dépôt
                                        source{" "}
                                        {selectedFromWarehouseLabel
                                          ? `« ${selectedFromWarehouseLabel} »`
                                          : ""}
                                        .
                                      </p>
                                    )
                                  ) : null}
                                  {watchedWarehouseId ? (
                                    destinationLinked ? (
                                      <p className="text-muted-foreground">
                                        Dépôt de destination{" "}
                                        <span className="font-medium text-foreground">
                                          {selectedWarehouseLabel}
                                        </span>{" "}
                                        associé (stock actuel :{" "}
                                        {Number(destinationEntry?.stock ?? 0)})
                                      </p>
                                    ) : (
                                      <p className="font-medium text-destructive">
                                        Ce produit n'est pas associé au dépôt de
                                        destination{" "}
                                        {selectedWarehouseLabel
                                          ? `« ${selectedWarehouseLabel} »`
                                          : ""}
                                        .
                                      </p>
                                    )
                                  ) : null}
                                </div>
                              )}

                              {selectedProduct &&
                                !isDepotTransfer &&
                                selectedExportType && (
                                  <div className="mt-3 rounded-lg border border-border/70 bg-muted/30 p-3">
                                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                      <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                                        <Warehouse className="h-3.5 w-3.5 text-primary" />
                                        Stock sorti par dépôt
                                      </p>
                                      <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                                        {Number(item.exitedStock) || 0} unité
                                        {(Number(item.exitedStock) || 0) > 1
                                          ? "s"
                                          : ""}{" "}
                                        au total
                                      </span>
                                    </div>

                                    {stockEntries.length === 0 ? (
                                      <p className="text-xs font-medium text-destructive">
                                        Aucun dépôt associé à ce produit.
                                      </p>
                                    ) : item.warehouseStocks.length === 0 ? (
                                      <p className="text-xs text-muted-foreground">
                                        Chargement des dépôts du produit...
                                      </p>
                                    ) : (
                                      <div className="space-y-2">
                                        {item.warehouseStocks.map(
                                          (entry, warehouseIndex) => {
                                            const stockEntry = stockEntries.find(
                                              (stock) =>
                                                Number(
                                                  stock.warehouseId ??
                                                    stock.warehouse?.id,
                                                ) ===
                                                Number(entry.warehouseId),
                                            );
                                            const warehouseLabel =
                                              stockEntry?.warehouse?.name ??
                                              warehouseOptions.find(
                                                (option) =>
                                                  Number(option.value) ===
                                                  Number(entry.warehouseId),
                                              )?.label ??
                                              `Dépôt #${entry.warehouseId}`;

                                            return (
                                              <div
                                                key={`${entry.warehouseId}-${warehouseIndex}`}
                                                className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_180px] sm:items-start"
                                              >
                                                <div className="flex min-h-11 items-center justify-between gap-2 rounded-lg border border-border/70 bg-background px-3 py-2">
                                                  <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                                                    <Warehouse className="h-4 w-4 text-primary" />
                                                    {warehouseLabel}
                                                  </span>
                                                  <span className="text-xs text-muted-foreground">
                                                    Disponible :{" "}
                                                    {Number(
                                                      stockEntry?.stock ?? 0,
                                                    )}
                                                  </span>
                                                </div>
                                                <div>
                                                  <Input
                                                    type="number"
                                                    min="0"
                                                    step="1"
                                                    inputMode="numeric"
                                                    placeholder="Quantité sortie"
                                                    value={entry.exitedStock}
                                                    onChange={(e) => {
                                                      const value =
                                                        e.target.value;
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
                                                </div>
                                              </div>
                                            );
                                          },
                                        )}
                                      </div>
                                    )}

                                    {itemErrors?.warehouseStocks && (
                                      <p className="mt-2 text-xs font-medium text-destructive">
                                        {itemErrors.warehouseStocks}
                                      </p>
                                    )}

                                    <p className="mt-2 text-[11px] text-muted-foreground">
                                      Stock total disponible tous dépôts
                                      confondus :{" "}
                                      <span className="font-medium text-foreground">
                                        {totalAvailable}
                                      </span>
                                    </p>
                                  </div>
                                )}
                            </div>

                            <div
                              className={cn(
                                "grid grid-cols-1 gap-4",
                                isDepotTransfer && "sm:grid-cols-2",
                              )}
                            >
                              {/* Exited stock — manual only for depot transfers;
                                  site/external exports derive it from the
                                  per-warehouse split above. */}
                              {isDepotTransfer && (
                                <div>
                                  <Label className="flex items-center gap-2 text-xs">
                                    <Boxes className="h-3.5 w-3.5 text-muted-foreground" />
                                    Stock sorti
                                    <span className="text-destructive">*</span>
                                  </Label>
                                  <Input
                                    type="number"
                                    min="0"
                                    step="1"
                                    inputMode="numeric"
                                    placeholder="0"
                                    value={item.exitedStock}
                                    onChange={(e) => {
                                      const value = e.target.value;
                                      if (/^\d*$/.test(value)) {
                                        updateItem(index, "exitedStock", value);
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
                                  {itemErrors?.exitedStock && (
                                    <p className="mt-1 text-xs font-medium text-destructive">
                                      {itemErrors.exitedStock}
                                    </p>
                                  )}
                                </div>
                              )}

                              {/* Unit price */}
                              <div>
                                <Label className="flex items-center gap-2 text-xs">
                                  <Coins className="h-3.5 w-3.5 text-muted-foreground" />
                                  Prix unitaire (TND)
                                  <span className="text-destructive">*</span>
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
                                {itemErrors?.unitPrice && (
                                  <p className="mt-1 text-xs font-medium text-destructive">
                                    {itemErrors.unitPrice}
                                  </p>
                                )}
                              </div>
                            </div>

                            {lineTotalWithoutTva > 0 && (
                              <div className="grid grid-cols-1 gap-2 rounded-lg border border-border/70 bg-muted/30 px-3 py-2.5 sm:grid-cols-2">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                    Total sans TVA
                                  </span>
                                  <span className="text-sm font-semibold text-foreground">
                                    {formatPrice(lineTotalWithoutTva)}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between gap-2 sm:border-l sm:border-border/70 sm:pl-3">
                                  <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                    Total avec TVA
                                    {tvaRate > 0 ? ` (${tvaRate}%)` : ""}
                                  </span>
                                  <span className="text-sm font-semibold text-primary">
                                    {formatPrice(lineTotalWithTva)}
                                  </span>
                                </div>
                              </div>
                            )}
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
                <ProductFormActions note="Les champs marqués d'un astérisque sont obligatoires.">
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
                    Créer la sortie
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
                    icon={<ArrowUpRight className="h-3.5 w-3.5" />}
                    label="Type de sortie"
                    value={selectedTypeLabel}
                    placeholder="Non renseigné"
                  />
                  {selectedExportType === "to-warehouse" && (
                    <SummaryRow
                      icon={<Warehouse className="h-3.5 w-3.5" />}
                      label="Dépôt source"
                      value={selectedFromWarehouseLabel}
                      placeholder="Non renseigné"
                    />
                  )}
                  <SummaryRow
                    icon={destinationSummary.icon}
                    label={destinationSummary.label}
                    value={destinationLabel}
                    placeholder={
                      selectedExportType ? "Non renseignée" : "Choisir un type"
                    }
                  />
                  <SummaryRow
                    icon={<Truck className="h-3.5 w-3.5" />}
                    label="Méthode d'expédition"
                    value={watchedShippingMethod?.trim() || ""}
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
                    label="Total sans TVA"
                    value={
                      totalAmountWithoutTva > 0
                        ? formatPrice(totalAmountWithoutTva)
                        : ""
                    }
                    placeholder="0,00 DT"
                  />
                  <SummaryRow
                    icon={<Coins className="h-3.5 w-3.5" />}
                    label="Total avec TVA"
                    value={
                      totalAmountWithTva > 0
                        ? formatPrice(totalAmountWithTva)
                        : ""
                    }
                    placeholder="0,00 DT"
                  />
                </ProductSummaryCard>

                <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3.5 text-sm text-primary">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                  <p className="text-xs leading-relaxed text-foreground/80">
                    {selectedExportType === "to-warehouse"
                      ? "À la confirmation, le stock sera transféré du dépôt source vers le dépôt de destination pour chaque produit."
                      : "À la confirmation, le stock sorti sera déduit de chaque dépôt selon les quantités saisies par produit."}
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
