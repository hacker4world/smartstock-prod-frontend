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
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusBanner } from "@/components/reusables/status-banner";
import { CustomSelect } from "@/components/reusables/CustomSelect";
import {
  useCreateImport,
  ImportTab,
} from "@/hooks/pending-imports/useCreateImport";
import {
  Loader2,
  Plus,
  Trash2,
  Package,
  FileText,
  Upload,
  Info,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Factory,
  User,
  MessageSquare,
  Boxes,
  ArrowLeft,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

export function CreateImportPage() {
  const navigate = useNavigate();

  const {
    form,
    activeTab,
    setActiveTab,
    goToNextTab,
    goToPrevTab,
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
    addItem,
    removeItem,
    updateItem,
    bonDeCommandeFile,
    bonDeLivraisonFile,
    setBonDeCommandeFile,
    setBonDeLivraisonFile,
    isLoading,
    onSubmit,
    reset,
    productsValidationErrors,
    error,
    documentsError,
  } = useCreateImport(() => navigate("/imports/pending"));

  const handleTabChange = (value: string) => {
    setActiveTab(value as ImportTab);
  };

  const handleCancel = () => {
    reset();
    navigate("/imports/pending");
  };

  return (
    <DashboardLayout>
      <div className="mb-6 flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleCancel}
          disabled={isLoading}
          className="gap-2"
        >
          <ArrowLeft className="h-4 w-4" /> Retour
        </Button>
        <h1 className="text-2xl font-bold tracking-tight">
          Ajouter une nouvelle entrée
        </h1>
      </div>

      <div className="mx-auto max-w-5xl rounded-xl border border-border bg-card p-8 shadow-sm">
        <Form {...form}>
          <form className="space-y-6" onSubmit={(e) => e.preventDefault()}>
            {error && (
              <StatusBanner
                variant="danger"
                title="Erreur"
                description={error}
              />
            )}

            <Tabs
              value={activeTab}
              onValueChange={handleTabChange}
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="basic" disabled={isLoading}>
                  <Info className="h-4 w-4 mr-2" />
                  Informations de base
                </TabsTrigger>
                <TabsTrigger value="products" disabled={isLoading}>
                  <Boxes className="h-4 w-4 mr-2" />
                  Produits
                </TabsTrigger>
                <TabsTrigger value="documents" disabled={isLoading}>
                  <FileText className="h-4 w-4 mr-2" />
                  Documents
                </TabsTrigger>
              </TabsList>

              {/* ── Tab 1: Basic Information ─────────────────── */}
              <TabsContent value="basic" className="mt-6">
                <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                  <FormField
                    control={form.control}
                    name="date"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          <Calendar className="h-3.5 w-3.5 inline mr-1 text-muted-foreground" />
                          Date
                        </FormLabel>
                        <FormControl>
                          <Input type="date" disabled={isLoading} {...field} />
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
                        <FormLabel>
                          <User className="h-3.5 w-3.5 inline mr-1 text-muted-foreground" />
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
                        <FormLabel>
                          <Factory className="h-3.5 w-3.5 inline mr-1 text-muted-foreground" />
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
                      <FormItem className="sm:col-span-2 lg:col-span-3">
                        <FormLabel>
                          <MessageSquare className="h-3.5 w-3.5 inline mr-1 text-muted-foreground" />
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
              </TabsContent>

              {/* ── Tab 2: Products ──────────────────────────── */}
              <TabsContent value="products" className="space-y-4 mt-4">
                <div className="space-y-4">
                  {importItems.map((item, index) => (
                    <div
                      key={index}
                      className="rounded-lg border border-border p-4 space-y-3 relative"
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                          <Package className="h-4 w-4 text-primary" />
                          Produit {index + 1}
                        </h4>
                        {importItems.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeItem(index)}
                            disabled={isLoading}
                            className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          >
                            <span className="sr-only">
                              Supprimer le produit
                            </span>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>

                      {/* Product select — filtered client-side from the cached options */}
                      <div>
                        <FormLabel className="text-xs">
                          <Package className="h-3 w-3 inline mr-1 text-muted-foreground" />
                          Produit
                        </FormLabel>
                        <CustomSelect
                          options={productOptions}
                          value={item.productId || ""}
                          onValueChange={(value) =>
                            updateItem(index, "productId", Number(value))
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
                        />
                      </div>

                      {productsValidationErrors[index]?.productId && (
                        <p className="text-xs font-medium text-destructive mt-1">
                          {productsValidationErrors[index].productId}
                        </p>
                      )}

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {/* Entered stock */}
                        <div>
                          <FormLabel className="text-xs">
                            Stock entré
                          </FormLabel>
                          <Input
                            type="number"
                            min="0"
                            step="1"
                            inputMode="numeric"
                            placeholder="0"
                            value={item.enteredStock}
                            onChange={(e) => {
                              const value = e.target.value;
                              if (/^\d*$/.test(value)) {
                                updateItem(index, "enteredStock", value);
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
                            className="mt-1"
                          />
                          {productsValidationErrors[index]?.enteredStock && (
                            <p className="text-xs font-medium text-destructive mt-1">
                              {productsValidationErrors[index].enteredStock}
                            </p>
                          )}
                        </div>

                        {/* Unit price */}
                        <div>
                          <FormLabel className="text-xs">
                            Prix unitaire (TND)
                          </FormLabel>
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="0.00"
                            value={item.unitPrice}
                            onChange={(e) =>
                              updateItem(index, "unitPrice", e.target.value)
                            }
                            disabled={isLoading}
                            className="mt-1"
                          />
                          {productsValidationErrors[index]?.unitPrice && (
                            <p className="text-xs font-medium text-destructive mt-1">
                              {productsValidationErrors[index].unitPrice}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Add product button */}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addItem}
                  disabled={isLoading}
                  className="w-full gap-2 border-dashed"
                >
                  <Plus className="h-4 w-4" />
                  Ajouter un produit
                </Button>
              </TabsContent>

              {/* ── Tab 3: Documents ─────────────────────────── */}
              <TabsContent value="documents" className="space-y-4 mt-4">
                {documentsError && (
                  <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 mb-4">
                    <p className="text-sm font-medium text-destructive">
                      {documentsError}
                    </p>
                  </div>
                )}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {/* Bon de commande */}
                  <div className="space-y-2 rounded-lg border border-border p-4">
                    <FormLabel>
                      <Upload className="h-3.5 w-3.5 inline mr-1 text-muted-foreground" />
                      Bon de commande
                    </FormLabel>
                    <Input
                      type="file"
                      accept=".pdf"
                      onChange={(e) =>
                        setBonDeCommandeFile(e.target.files?.[0] ?? null)
                      }
                      disabled={isLoading}
                      className="flex-1"
                    />
                    {bonDeCommandeFile && (
                      <p className="text-xs text-muted-foreground truncate">
                        Fichier sélectionné : {bonDeCommandeFile.name}
                      </p>
                    )}
                  </div>

                  {/* Bon de livraison */}
                  <div className="space-y-2 rounded-lg border border-border p-4">
                    <FormLabel>
                      <Upload className="h-3.5 w-3.5 inline mr-1 text-muted-foreground" />
                      Bon de livraison
                    </FormLabel>
                    <Input
                      type="file"
                      accept=".pdf"
                      onChange={(e) =>
                        setBonDeLivraisonFile(e.target.files?.[0] ?? null)
                      }
                      disabled={isLoading}
                      className="flex-1"
                    />
                    {bonDeLivraisonFile && (
                      <p className="text-xs text-muted-foreground truncate">
                        Fichier sélectionné : {bonDeLivraisonFile.name}
                      </p>
                    )}
                  </div>
                </div>
              </TabsContent>
            </Tabs>

            {/* ── Footer with navigation ────────────────────── */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex gap-2">
                {activeTab !== "basic" && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={goToPrevTab}
                    disabled={isLoading}
                    className="gap-1"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Précédent
                  </Button>
                )}
              </div>

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCancel}
                  disabled={isLoading}
                >
                  Annuler
                </Button>

                {activeTab !== "documents" ? (
                  <Button
                    type="button"
                    onClick={goToNextTab}
                    disabled={isLoading}
                    className="gap-1"
                  >
                    Suivant
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    onClick={form.handleSubmit(onSubmit)}
                    disabled={isLoading}
                    className="gap-2"
                  >
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                    Créer l'entrée
                  </Button>
                )}
              </div>
            </div>
          </form>
        </Form>
      </div>
    </DashboardLayout>
  );
}
