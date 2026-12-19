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
  useCreateRequest,
  RequestTab,
} from "@/hooks/pending-requests/useCreateRequest";
import {
  Loader2,
  Plus,
  Trash2,
  Package,
  Info,
  ChevronLeft,
  ChevronRight,
  Calendar,
  MessageSquare,
  Boxes,
  HardHat,
  ArrowLeft,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { FieldErrors } from "react-hook-form";
import type { CreateRequestFormData } from "@/models/form-validations/request.schema";

export function CreateRequestPage() {
  const navigate = useNavigate();

  const {
    form,
    activeTab,
    setActiveTab,
    goToNextTab,
    goToPrevTab,
    siteOptions,
    loadingSites,
    sitesError,
    hasMoreSites,
    loadingMoreSites,
    handleSiteOpen,
    handleSiteSearch,
    handleSiteLoadMore,
    productOptions,
    loadingProducts,
    productsError,
    hasMoreProducts,
    loadingMoreProducts,
    handleProductOpen,
    handleProductSearch,
    handleProductLoadMore,
    requestItems,
    addItem,
    removeItem,
    updateItem,
    isLoading,
    error,
    onSubmit,
    reset,
    productsValidationErrors,
  } = useCreateRequest(() => navigate("/article-requests/pending-requests"));

  const handleTabChange = (value: string) => {
    setActiveTab(value as RequestTab);
  };

  const handleCancel = () => {
    reset();
    navigate("/article-requests/pending-requests");
  };

  const handleInvalidSubmit = (errors: FieldErrors<CreateRequestFormData>) => {
    if (errors.date || errors.constructionSiteId) {
      setActiveTab("basic");
    }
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
          Ajouter une nouvelle demande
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
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="basic" disabled={isLoading}>
                  <Info className="h-4 w-4 mr-2" />
                  Informations de base
                </TabsTrigger>
                <TabsTrigger value="products" disabled={isLoading}>
                  <Boxes className="h-4 w-4 mr-2" />
                  Produits
                </TabsTrigger>
              </TabsList>

              {/* ── Tab 1: Basic Information ─────────────────── */}
              <TabsContent value="basic" className="mt-6">
                <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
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
                    name="constructionSiteId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          <HardHat className="h-3.5 w-3.5 inline mr-1 text-muted-foreground" />
                          Chantier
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
                      <FormItem className="sm:col-span-2">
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
                  {requestItems.map((item, index) => (
                    <div
                      key={index}
                      className="rounded-lg border border-border p-4 space-y-3 relative"
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                          <Package className="h-4 w-4 text-primary" />
                          Produit {index + 1}
                        </h4>
                        {requestItems.length > 1 && (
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

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_180px] sm:items-start">
                        {/* Product select */}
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
                          {productsValidationErrors[index]?.productId && (
                            <p className="text-xs font-medium text-destructive mt-1">
                              {productsValidationErrors[index].productId}
                            </p>
                          )}
                        </div>

                        {/* Requested quantity */}
                        <div>
                          <FormLabel className="text-xs">
                            Quantité demandée
                          </FormLabel>
                          <Input
                            type="number"
                            min="1"
                            step="1"
                            inputMode="numeric"
                            placeholder="0"
                            value={item.requestedStock}
                            onChange={(e) => {
                              const value = e.target.value;
                              if (/^\d*$/.test(value)) {
                                updateItem(index, "requestedStock", value);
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
                          />
                          {productsValidationErrors[index]
                            ?.requestedStock && (
                            <p className="text-xs font-medium text-destructive mt-1">
                              {
                                productsValidationErrors[index]
                                  .requestedStock
                              }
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

                {activeTab !== "products" ? (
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
                    onClick={form.handleSubmit(onSubmit, handleInvalidSubmit)}
                    disabled={isLoading}
                    className="gap-2"
                  >
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                    Créer la demande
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
