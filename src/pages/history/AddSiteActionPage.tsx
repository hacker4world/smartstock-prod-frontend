import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Boxes,
  Calendar,
  CheckCircle2,
  HardHat,
  Info,
  Loader2,
  MapPin,
  MessageSquare,
  Package,
  PackagePlus,
  Plus,
  RotateCcw,
  Trash2,
  Truck,
  type LucideIcon,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { NotFound } from "@/pages/NotFound";
import { StatusBanner } from "@/components/reusables/status-banner";
import { CustomSelect } from "@/components/reusables/CustomSelect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  ProductFormActions,
  ProductFormSection as FormSection,
  ProductSummaryCard,
  ProductSummaryRow as SummaryRow,
} from "@/components/reusables/ProductFormLayout";
import { isNotFoundError, isValidId } from "@/lib/api-error";
import { getConstructionSite } from "@/services/construction-site.service";
import { mapToSiteModel, type SiteModel } from "@/models/Site.model";
import { RETURN_REASONS } from "@/models/return.model";
import type { SiteActionType } from "@/models/siteAction.model";
import {
  useAddSiteAction,
  type ReturnActionItem,
} from "@/hooks/sites/useAddSiteAction";

const ACTION_TYPES: {
  value: SiteActionType;
  label: string;
  description: string;
  icon: LucideIcon;
}[] = [
  {
    value: "export",
    label: "Sortie",
    description: "Une sortie de stock vers ce chantier",
    icon: ArrowUpRight,
  },
  {
    value: "request",
    label: "Demande",
    description: "Une demande d'articles pour ce chantier",
    icon: PackagePlus,
  },
  {
    value: "return",
    label: "Retour",
    description: "Un retour d'articles depuis ce chantier",
    icon: RotateCcw,
  },
];

const REASON_OPTIONS = RETURN_REASONS.map((reason) => ({
  value: reason.id,
  label: reason.label,
}));

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mt-1 text-xs font-medium text-destructive">{message}</p>
  );
}

export function AddSiteActionPage() {
  const { id } = useParams<{ id: string }>();
  const siteId = Number(id);
  const navigate = useNavigate();

  const [site, setSite] = useState<SiteModel | null>(null);
  const [loadingSite, setLoadingSite] = useState(true);
  const [siteNotFound, setSiteNotFound] = useState(false);

  useEffect(() => {
    if (!isValidId(siteId)) {
      setSiteNotFound(true);
      setLoadingSite(false);
      return;
    }

    let active = true;
    setLoadingSite(true);
    setSiteNotFound(false);
    getConstructionSite(siteId)
      .then((response) => {
        if (!active) return;
        setSite(mapToSiteModel(response.data));
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (isNotFoundError(err)) {
          setSiteNotFound(true);
        }
      })
      .finally(() => {
        if (active) setLoadingSite(false);
      });

    return () => {
      active = false;
    };
  }, [siteId]);

  const handleSuccess = useCallback(() => {
    navigate(`/construction-site/${siteId}`);
  }, [navigate, siteId]);

  const {
    actionType,
    setActionType,
    date,
    setDate,
    observation,
    setObservation,
    maxDate,
    completionDateLabel,

    shippingMethod,
    setShippingMethod,
    exportTransporterName,
    setExportTransporterName,
    exportTransporterMatricule,
    setExportTransporterMatricule,
    exportItems,
    addExportItem,
    removeExportItem,
    updateExportItem,
    updateExportWarehouseStock,

    requestItems,
    addRequestItem,
    removeRequestItem,
    updateRequestItem,

    returnTransporterName,
    setReturnTransporterName,
    returnTransporterMatricule,
    setReturnTransporterMatricule,
    returnItems,
    addReturnItem,
    removeReturnItem,
    updateReturnItem,

    warehouseNames,

    productOptions,
    loadingProducts,
    productsError,
    hasMoreProducts,
    loadingMoreProducts,
    handleProductOpen,
    handleProductSearch,
    handleProductLoadMore,

    fieldErrors,
    error,
    isLoading,
    submit,
  } = useAddSiteAction(site, handleSuccess);

  const errorFor = (key: string) => fieldErrors[key];

  if (siteNotFound) {
    return <NotFound />;
  }

  if (loadingSite) {
    return (
      <DashboardLayout>
        <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" />
          <p className="text-sm">Chargement du chantier...</p>
        </div>
      </DashboardLayout>
    );
  }

  if (!site) {
    return (
      <DashboardLayout>
        <div className="mx-auto max-w-2xl">
          <StatusBanner
            variant="danger"
            title="Erreur"
            description="Impossible de charger les informations du chantier."
          />
        </div>
      </DashboardLayout>
    );
  }

  if (site.status !== "completed") {
    return (
      <DashboardLayout>
        <div className="mx-auto max-w-3xl">
          <Button
            variant="ghost"
            onClick={() => navigate(`/construction-site/${siteId}`)}
            className="mb-6 -ml-3 gap-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour au chantier
          </Button>
          <StatusBanner
            variant="warning"
            title="Chantier non terminé"
            description="Une action ne peut être ajoutée qu'à l'historique d'un chantier terminé."
          />
        </div>
      </DashboardLayout>
    );
  }

  const selectedType = ACTION_TYPES.find((type) => type.value === actionType);
  const selectedProductsCount =
    actionType === "export"
      ? exportItems.filter((item) => Number(item.productId) > 0).length
      : actionType === "request"
        ? requestItems.filter((item) => Number(item.productId) > 0).length
        : returnItems.filter((item) => Number(item.productId) > 0).length;

  const submitLabel =
    actionType === "export"
      ? "Ajouter la sortie"
      : actionType === "request"
        ? "Ajouter la demande"
        : "Ajouter le retour";

  return (
    <DashboardLayout>
      <div className="w-full">
        {/* ── Header ─────────────────────────────────────── */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
              <Calendar className="h-6 w-6" />
            </div>
            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Chantiers / Ajouter une action
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-foreground">
                Ajouter une action
              </h1>
              <p className="mt-1 max-w-2xl text-muted-foreground">
                Enregistrez une sortie, une demande ou un retour déjà confirmé
                dans l'historique de{" "}
                <span className="font-medium text-foreground">
                  {site.name}
                </span>
                .
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={() => navigate(`/construction-site/${siteId}`)}
            disabled={isLoading}
            className="h-10 shrink-0 gap-2 border-border shadow-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour au chantier
          </Button>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          {error && (
            <div className="mb-6">
              <StatusBanner
                variant="danger"
                title="Erreur lors de l'ajout de l'action"
                description={error}
              />
            </div>
          )}

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="space-y-6">
              {/* ── 1. General information ─────────────────── */}
              <FormSection
                step="01"
                icon={<Info className="h-5 w-5" />}
                title="Informations générales"
                description="Choisissez la date et le type d'action à ajouter à l'historique."
              >
                <div className="space-y-5">
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <div>
                      <Label
                        htmlFor="site-action-date"
                        className="flex items-center gap-2"
                      >
                        <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                        Date de l'action
                        <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="site-action-date"
                        type="date"
                        value={date}
                        max={maxDate}
                        onChange={(event) => setDate(event.target.value)}
                        disabled={isLoading}
                        className="mt-1 h-11"
                      />
                      <p className="mt-1 text-xs text-muted-foreground">
                        La date doit être antérieure au{" "}
                        <span className="font-medium text-foreground">
                          {completionDateLabel || "la date de clôture"}
                        </span>{" "}
                        (date de clôture du chantier).
                      </p>
                      <FieldError message={errorFor("date")} />
                    </div>

                    <div>
                      <Label className="flex items-center gap-2">
                        <HardHat className="h-3.5 w-3.5 text-muted-foreground" />
                        Chantier
                      </Label>
                      <div className="mt-1 flex h-11 items-center gap-2 rounded-md border border-input bg-muted/40 px-3 text-sm">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                        <span className="truncate font-medium text-foreground">
                          {site.name}
                        </span>
                        {site.address?.trim() && (
                          <span className="truncate text-xs text-muted-foreground">
                            — {site.address}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Le chantier est verrouillé sur celui sélectionné.
                      </p>
                    </div>
                  </div>

                  <div>
                    <Label className="flex items-center gap-2">
                      Type d'action
                      <span className="text-destructive">*</span>
                    </Label>
                    <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {ACTION_TYPES.map((type) => {
                        const Icon = type.icon;
                        const selected = actionType === type.value;
                        return (
                          <button
                            key={type.value}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => setActionType(type.value)}
                            disabled={isLoading}
                            className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
                              selected
                                ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                                : "border-border bg-background hover:bg-muted/40"
                            }`}
                          >
                            <span
                              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                                selected
                                  ? "bg-primary text-primary-foreground"
                                  : "bg-muted text-muted-foreground"
                              }`}
                            >
                              <Icon className="h-4 w-4" />
                            </span>
                            <span className="min-w-0">
                              <span className="block text-sm font-semibold text-foreground">
                                {type.label}
                              </span>
                              <span className="mt-0.5 block text-xs text-muted-foreground">
                                {type.description}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </FormSection>

              {/* ── 2. Action-specific details ─────────────── */}
              <FormSection
                step="02"
                icon={
                  actionType === "export" ? (
                    <Truck className="h-5 w-5" />
                  ) : actionType === "request" ? (
                    <MessageSquare className="h-5 w-5" />
                  ) : (
                    <RotateCcw className="h-5 w-5" />
                  )
                }
                title={
                  actionType === "export"
                    ? "Détails de la sortie"
                    : actionType === "request"
                      ? "Détails de la demande"
                      : "Détails du retour"
                }
                description={
                  actionType === "export"
                    ? "Renseignez les informations de transport et une observation éventuelle."
                    : actionType === "request"
                      ? "Ajoutez une observation éventuelle pour cette demande."
                      : "Renseignez les informations du transporteur et une observation éventuelle."
                }
              >
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {actionType === "export" && (
                    <>
                      <div>
                        <Label
                          htmlFor="export-shipping-method"
                          className="flex items-center gap-2"
                        >
                          <Truck className="h-3.5 w-3.5 text-muted-foreground" />
                          Méthode d'expédition
                          <span className="text-destructive">*</span>
                        </Label>
                        <Input
                          id="export-shipping-method"
                          placeholder="Ex : Nos propres moyens"
                          value={shippingMethod}
                          onChange={(event) =>
                            setShippingMethod(event.target.value)
                          }
                          disabled={isLoading}
                          className="mt-1 h-11"
                        />
                        <FieldError
                          message={errorFor("shippingMethod")}
                        />
                      </div>

                      <div>
                        <Label
                          htmlFor="export-transporter-name"
                          className="flex items-center gap-2"
                        >
                          <Truck className="h-3.5 w-3.5 text-muted-foreground" />
                          Nom du chauffeur
                          <span className="text-destructive">*</span>
                        </Label>
                        <Input
                          id="export-transporter-name"
                          placeholder="Ex : Société Transport"
                          value={exportTransporterName}
                          onChange={(event) =>
                            setExportTransporterName(event.target.value)
                          }
                          disabled={isLoading}
                          className="mt-1 h-11"
                        />
                        <FieldError message={errorFor("transporterName")} />
                      </div>

                      <div>
                        <Label
                          htmlFor="export-transporter-matricule"
                          className="flex items-center gap-2"
                        >
                          <Truck className="h-3.5 w-3.5 text-muted-foreground" />
                          Matricule voiture du chauffeur
                          <span className="text-destructive">*</span>
                        </Label>
                        <Input
                          id="export-transporter-matricule"
                          placeholder="Ex : 1234-AB-56"
                          value={exportTransporterMatricule}
                          onChange={(event) =>
                            setExportTransporterMatricule(event.target.value)
                          }
                          disabled={isLoading}
                          className="mt-1 h-11"
                        />
                        <FieldError
                          message={errorFor("transporterMatricule")}
                        />
                      </div>
                    </>
                  )}

                  {actionType === "return" && (
                    <>
                      <div>
                        <Label
                          htmlFor="return-transporter-name"
                          className="flex items-center gap-2"
                        >
                          <Truck className="h-3.5 w-3.5 text-muted-foreground" />
                          Nom du chauffeur
                          <span className="text-destructive">*</span>
                        </Label>
                        <Input
                          id="return-transporter-name"
                          placeholder="Ex : Société Transport"
                          value={returnTransporterName}
                          onChange={(event) =>
                            setReturnTransporterName(event.target.value)
                          }
                          disabled={isLoading}
                          className="mt-1 h-11"
                        />
                        <FieldError message={errorFor("transporterName")} />
                      </div>

                      <div>
                        <Label
                          htmlFor="return-transporter-matricule"
                          className="flex items-center gap-2"
                        >
                          <Truck className="h-3.5 w-3.5 text-muted-foreground" />
                          Matricule voiture du chauffeur
                          <span className="text-destructive">*</span>
                        </Label>
                        <Input
                          id="return-transporter-matricule"
                          placeholder="Ex : 1234-AB-56"
                          value={returnTransporterMatricule}
                          onChange={(event) =>
                            setReturnTransporterMatricule(event.target.value)
                          }
                          disabled={isLoading}
                          className="mt-1 h-11"
                        />
                        <FieldError
                          message={errorFor("transporterMatricule")}
                        />
                      </div>
                    </>
                  )}

                  <div className="md:col-span-2">
                    <Label
                      htmlFor="site-action-observation"
                      className="flex items-center gap-2"
                    >
                      <MessageSquare className="h-3.5 w-3.5 text-muted-foreground" />
                      Observation
                    </Label>
                    <Textarea
                      id="site-action-observation"
                      placeholder="Entrez une observation (optionnel)"
                      value={observation}
                      onChange={(event) => setObservation(event.target.value)}
                      disabled={isLoading}
                      rows={3}
                      className="mt-1"
                    />
                  </div>
                </div>
              </FormSection>

              {/* ── 3. Products ────────────────────────────── */}
              <FormSection
                step="03"
                icon={<Boxes className="h-5 w-5" />}
                title={
                  actionType === "export"
                    ? "Produits sortis"
                    : actionType === "request"
                      ? "Produits demandés"
                      : "Produits retournés"
                }
                description={
                  actionType === "export"
                    ? "Sélectionnez les produits sortis, leur prix unitaire et la quantité par dépôt."
                    : actionType === "request"
                      ? "Sélectionnez les produits et les quantités demandées."
                      : "Sélectionnez les produits retournés, leur quantité, leur motif et l'option de remise en stock."
                }
              >
                <div className="space-y-4">
                  {actionType === "export" &&
                    exportItems.map((item, index) => (
                      <div
                        key={index}
                        className="rounded-xl border border-border bg-background p-4 shadow-sm"
                      >
                        <div className="mb-4 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                              <Package className="h-4 w-4" />
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-foreground">
                                Produit {index + 1}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                Sélectionnez le produit, le prix et les quantités
                                par dépôt.
                              </p>
                            </div>
                          </div>
                          {exportItems.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => removeExportItem(index)}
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
                          <div className="sm:col-span-2">
                            <Label className="text-xs">
                              Produit <span className="text-destructive">*</span>
                            </Label>
                            <div className="mt-1">
                              <CustomSelect
                                options={productOptions}
                                value={item.productId || ""}
                                onValueChange={(value) =>
                                  updateExportItem(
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
                            <FieldError
                              message={errorFor(
                                `exportItems.${index}.productId`,
                              )}
                            />
                          </div>
                          <div>
                            <Label className="text-xs">
                              Prix unitaire{" "}
                              <span className="text-destructive">*</span>
                            </Label>
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              placeholder="0.00"
                              value={item.unitPrice}
                              onChange={(event) =>
                                updateExportItem(
                                  index,
                                  "unitPrice",
                                  event.target.value,
                                )
                              }
                              disabled={isLoading}
                              className="mt-1 h-11"
                            />
                            <FieldError
                              message={errorFor(
                                `exportItems.${index}.unitPrice`,
                              )}
                            />
                          </div>
                        </div>

                        <div className="mt-4 rounded-lg border border-border/70 bg-muted/30 p-3">
                          <p className="mb-2 text-xs font-medium text-muted-foreground">
                            Quantités sorties par dépôt
                          </p>
                          {item.warehouseStocks.length === 0 ? (
                            <p className="text-xs text-muted-foreground">
                              Sélectionnez un produit associé à un dépôt pour
                              saisir les quantités.
                            </p>
                          ) : (
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              {item.warehouseStocks.map(
                                (entry, warehouseIndex) => (
                                  <div key={entry.warehouseId}>
                                    <Label className="text-xs">
                                      {warehouseNames[entry.warehouseId] ??
                                        `Dépôt #${entry.warehouseId}`}
                                    </Label>
                                    <Input
                                      type="number"
                                      min="0"
                                      step="1"
                                      inputMode="numeric"
                                      placeholder="0"
                                      value={entry.exitedStock}
                                      onChange={(event) => {
                                        const value = event.target.value;
                                        if (/^\d*$/.test(value)) {
                                          updateExportWarehouseStock(
                                            index,
                                            warehouseIndex,
                                            value,
                                          );
                                        }
                                      }}
                                      disabled={isLoading}
                                      className="mt-1 h-10"
                                    />
                                  </div>
                                ),
                              )}
                            </div>
                          )}
                          {Number(item.exitedStock) > 0 && (
                            <p className="mt-2 text-xs font-medium text-foreground">
                              Quantité totale : {item.exitedStock}
                            </p>
                          )}
                          <FieldError
                            message={errorFor(
                              `exportItems.${index}.warehouseStocks`,
                            )}
                          />
                        </div>
                      </div>
                    ))}

                  {actionType === "request" &&
                    requestItems.map((item, index) => (
                      <div
                        key={index}
                        className="rounded-xl border border-border bg-background p-4 shadow-sm"
                      >
                        <div className="mb-4 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                              <Package className="h-4 w-4" />
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-foreground">
                                Produit {index + 1}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                Sélectionnez le produit et la quantité demandée.
                              </p>
                            </div>
                          </div>
                          {requestItems.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => removeRequestItem(index)}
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
                          <div className="sm:col-span-2">
                            <Label className="text-xs">
                              Produit <span className="text-destructive">*</span>
                            </Label>
                            <div className="mt-1">
                              <CustomSelect
                                options={productOptions}
                                value={item.productId || ""}
                                onValueChange={(value) =>
                                  updateRequestItem(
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
                            <FieldError
                              message={errorFor(
                                `requestItems.${index}.productId`,
                              )}
                            />
                          </div>
                          <div>
                            <Label className="text-xs">
                              Quantité demandée{" "}
                              <span className="text-destructive">*</span>
                            </Label>
                            <Input
                              type="number"
                              min="1"
                              step="1"
                              inputMode="numeric"
                              placeholder="0"
                              value={item.requestedStock}
                              onChange={(event) => {
                                const value = event.target.value;
                                if (/^\d*$/.test(value)) {
                                  updateRequestItem(
                                    index,
                                    "requestedStock",
                                    value,
                                  );
                                }
                              }}
                              disabled={isLoading}
                              className="mt-1 h-11"
                            />
                            <FieldError
                              message={errorFor(
                                `requestItems.${index}.requestedStock`,
                              )}
                            />
                          </div>
                        </div>
                      </div>
                    ))}

                  {actionType === "return" &&
                    returnItems.map((item, index) => (
                      <div
                        key={index}
                        className="rounded-xl border border-border bg-background p-4 shadow-sm"
                      >
                        <div className="mb-4 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                              <Package className="h-4 w-4" />
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-foreground">
                                Produit {index + 1}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                Sélectionnez le produit, la quantité et le motif
                                du retour.
                              </p>
                            </div>
                          </div>
                          {returnItems.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => removeReturnItem(index)}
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
                          <div className="sm:col-span-2">
                            <Label className="text-xs">
                              Produit <span className="text-destructive">*</span>
                            </Label>
                            <div className="mt-1">
                              <CustomSelect
                                options={productOptions}
                                value={item.productId || ""}
                                onValueChange={(value) =>
                                  updateReturnItem(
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
                            <FieldError
                              message={errorFor(
                                `returnItems.${index}.productId`,
                              )}
                            />
                          </div>
                          <div>
                            <Label className="text-xs">
                              Stock retourné{" "}
                              <span className="text-destructive">*</span>
                            </Label>
                            <Input
                              type="number"
                              min="1"
                              step="1"
                              inputMode="numeric"
                              placeholder="0"
                              value={item.returnedStock}
                              onChange={(event) => {
                                const value = event.target.value;
                                if (/^\d*$/.test(value)) {
                                  updateReturnItem(
                                    index,
                                    "returnedStock",
                                    value,
                                  );
                                }
                              }}
                              disabled={isLoading}
                              className="mt-1 h-11"
                            />
                            <FieldError
                              message={errorFor(
                                `returnItems.${index}.returnedStock`,
                              )}
                            />
                          </div>
                        </div>

                        <div className="mt-4 rounded-lg border border-border/70 bg-muted/30 p-3">
                          <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                            <MessageSquare className="h-3.5 w-3.5 text-primary" />
                            Motif du retour
                          </p>
                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                              <CustomSelect
                                options={REASON_OPTIONS}
                                value={item.reason || ""}
                                onValueChange={(value) =>
                                  updateReturnItem(
                                    index,
                                    "reason",
                                    String(value),
                                  )
                                }
                                placeholder="Sélectionner un motif"
                                disabled={isLoading}
                                className="h-11"
                              />
                              <FieldError
                                message={errorFor(
                                  `returnItems.${index}.reason`,
                                )}
                              />
                            </div>
                            {item.reason === "autre" && (
                              <div>
                                <Textarea
                                  placeholder="Précisez la raison du retour..."
                                  rows={2}
                                  value={item.customReason ?? ""}
                                  onChange={(event) =>
                                    updateReturnItem(
                                      index,
                                      "customReason",
                                      event.target.value,
                                    )
                                  }
                                  disabled={isLoading}
                                />
                                <FieldError
                                  message={errorFor(
                                    `returnItems.${index}.customReason`,
                                  )}
                                />
                              </div>
                            )}
                          </div>

                          <div className="mt-3 flex items-center gap-3 rounded-md border border-border bg-background p-3">
                            <Checkbox
                              id={`return-restock-${index}`}
                              checked={item.restock}
                              onCheckedChange={(checked) =>
                                updateReturnItem(
                                  index,
                                  "restock",
                                  checked === true,
                                )
                              }
                              disabled={isLoading}
                            />
                            <label
                              htmlFor={`return-restock-${index}`}
                              className="flex-1 cursor-pointer text-sm font-medium text-foreground"
                            >
                              Remettre ce produit en stock après le retour
                            </label>
                          </div>
                        </div>
                      </div>
                    ))}

                  <Button
                    type="button"
                    variant="outline"
                    onClick={
                      actionType === "export"
                        ? addExportItem
                        : actionType === "request"
                          ? addRequestItem
                          : addReturnItem
                    }
                    disabled={isLoading}
                    className="w-full gap-2 border-dashed"
                  >
                    <Plus className="h-4 w-4" />
                    Ajouter un produit
                  </Button>
                </div>
              </FormSection>

              <ProductFormActions note="L'action sera enregistrée avec le statut « Confirmée ».">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate(`/construction-site/${siteId}`)}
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
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  {submitLabel}
                </Button>
              </ProductFormActions>
            </div>

            {/* ── Summary sidebar ─────────────────────────── */}
            <aside className="lg:sticky lg:top-6">
              <ProductSummaryCard>
                <SummaryRow
                  icon={<Calendar className="h-3.5 w-3.5" />}
                  label="Date"
                  value={date}
                  placeholder="Non renseignée"
                />
                <SummaryRow
                  icon={<HardHat className="h-3.5 w-3.5" />}
                  label="Chantier"
                  value={site.name}
                  placeholder="Non renseigné"
                />
                <SummaryRow
                  icon={<Info className="h-3.5 w-3.5" />}
                  label="Type d'action"
                  value={selectedType?.label}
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
                  icon={<MessageSquare className="h-3.5 w-3.5" />}
                  label="Observation"
                  value={observation.trim()}
                  placeholder="Aucune observation"
                />
              </ProductSummaryCard>

              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3.5 text-sm text-primary">
                <Info className="mt-0.5 h-4 w-4 shrink-0" />
                <p className="text-xs leading-relaxed text-foreground/80">
                  L'action sera ajoutée directement avec le statut « Confirmée
                  ». Pour une sortie, le stock est déduit immédiatement ; pour
                  un retour, les produits cochés sont remis en stock.
                </p>
              </div>

              {actionType === "return" && (
                <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3.5">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <p className="text-xs leading-relaxed text-foreground/80">
                    Vérifiez les options de remise en stock et les informations
                    du chauffeur avant de valider : elles sont enregistrées
                    telles quelles avec le retour confirmé.
                  </p>
                </div>
              )}
            </aside>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
