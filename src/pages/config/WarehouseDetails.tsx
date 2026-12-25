import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { NotFound } from "@/pages/NotFound";
import { isNotFoundError, isValidId } from "@/lib/api-error";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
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
import { StatusBanner } from "@/components/reusables/status-banner";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import {
  Warehouse,
  Package,
  Truck,
  Loader2,
  ArrowLeft,
  Info,
  UserRoundPen,
  Trash2,
  Hash,
  DollarSign,
  Tags,
  Calendar as CalendarIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { toast } from "sonner";
import {
  getWarehouseById,
  deleteWarehouse,
} from "@/services/warehouse.service";
import { productClient } from "@/services/product.service";
import { findFilteredExports } from "@/services/export.service";
import { useUpdateWarehouse } from "@/hooks/warehouses/updateWarehouse.hook";
import type { WarehouseModel } from "@/models/Warehouse.model";
import type { Product } from "@/models/Product.model";
import type { ExportEntity } from "@/models/export.model";
import {
  EXPORT_TYPE_LABELS,
  EXPORT_TYPE_BADGE_CLASSES,
  EXPORT_TYPE_ICONS,
} from "@/models/export.model";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";

type InnerTabValue = "products" | "exports";
type OuterTabValue = "informations" | "edit";

export function WarehouseDetails() {
  const { id } = useParams<{ id: string }>();
  const warehouseId = Number(id);
  const navigate = useNavigate();

  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canUpdateWarehouse = permissionSet.has(PermissionName.UPDATE_WAREHOUSE);
  const canDeleteWarehouse = permissionSet.has(PermissionName.DELETE_WAREHOUSE);

  // ── Warehouse data ─────────────────────────────────────
  const [warehouse, setWarehouse] = useState<WarehouseModel | null>(null);
  const [warehouseLoading, setWarehouseLoading] = useState(true);
  const [warehouseError, setWarehouseError] = useState<string | null>(null);
  const [warehouseNotFound, setWarehouseNotFound] = useState(false);

  // ── Outer tab (informations / edit) ────────────────────
  const [outerTab, setOuterTab] = useState<OuterTabValue>("informations");

  // ── Inner tab (products / exports) ─────────────────────
  const [activeTab, setActiveTab] = useState<InnerTabValue>("products");

  // ── Products ───────────────────────────────────────────
  const [products, setProducts] = useState<Product[]>([]);
  const [productsTotal, setProductsTotal] = useState(0);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsPage, setProductsPage] = useState(1);
  const productsPageSize = 10;

  // ── Exports ────────────────────────────────────────────
  const [exports, setExports] = useState<ExportEntity[]>([]);
  const [exportsTotal, setExportsTotal] = useState(0);
  const [exportsLoading, setExportsLoading] = useState(false);
  const [exportsPage, setExportsPage] = useState(1);
  const exportsPageSize = 10;

  // ── Delete modal ───────────────────────────────────────
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // ── Update form hook ───────────────────────────────────
  const safeWarehouse: WarehouseModel = warehouse ?? {
    id: 0,
    name: "",
  };

  const {
    form,
    isLoading: updateLoading,
    error: updateError,
    onSubmit,
    reset: resetUpdateForm,
    setError: setUpdateError,
  } = useUpdateWarehouse(safeWarehouse, () => {
    fetchWarehouse();
    setOuterTab("informations");
  });

  // ── Fetch warehouse ────────────────────────────────────
  const fetchWarehouse = useCallback(async () => {
    if (!isValidId(warehouseId)) {
      setWarehouseNotFound(true);
      setWarehouseLoading(false);
      return;
    }
    setWarehouseNotFound(false);
    setWarehouseLoading(true);
    setWarehouseError(null);
    try {
      const response = await getWarehouseById(warehouseId);
      setWarehouse(response.data);
    } catch (err: unknown) {
      if (isNotFoundError(err)) {
        setWarehouseNotFound(true);
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : "Erreur lors du chargement du dépôt";
      setWarehouseError(message);
      toast.error("Impossible de charger le dépôt", {
        description: message,
      });
    } finally {
      setWarehouseLoading(false);
    }
  }, [warehouseId]);

  // ── Fetch products ─────────────────────────────────────
  const fetchProducts = useCallback(
    async (page: number) => {
      if (!warehouseId) return;
      setProductsLoading(true);
      try {
        const response = await productClient.getFiltered({
          page,
          pageSize: productsPageSize,
          filters: { warehouseId },
        });
        setProducts(response.data.data.items);
        setProductsTotal(response.data.data.total);
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Erreur lors du chargement";
        toast.error("Erreur lors du chargement des produits", {
          description: message,
        });
      } finally {
        setProductsLoading(false);
      }
    },
    [warehouseId],
  );

  // ── Fetch exports ──────────────────────────────────────
  const fetchExports = useCallback(
    async (page: number) => {
      if (!warehouseId) return;
      setExportsLoading(true);
      try {
        const response = await findFilteredExports({
          page,
          pageSize: exportsPageSize,
          filters: { warehouseId },
        });
        setExports(response.data.items);
        setExportsTotal(response.data.total);
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Erreur lors du chargement";
        toast.error("Erreur lors du chargement des sorties", {
          description: message,
        });
      } finally {
        setExportsLoading(false);
      }
    },
    [warehouseId],
  );

  // ── Handle delete ──────────────────────────────────────
  const handleDelete = async () => {
    if (!warehouse) return;
    setDeleteLoading(true);
    try {
      await deleteWarehouse(warehouse.id);
      toast("Dépôt supprimé avec succès");
      navigate("/config/warehouses");
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Erreur lors de la suppression du dépôt";
      toast.error(message);
    } finally {
      setDeleteLoading(false);
      setShowDeleteModal(false);
    }
  };

  // ── Load on mount ──────────────────────────────────────
  useEffect(() => {
    fetchWarehouse();
  }, [fetchWarehouse]);

  // ── Load data when inner tab or page changes ───────────
  useEffect(() => {
    switch (activeTab) {
      case "products":
        fetchProducts(productsPage);
        break;
      case "exports":
        fetchExports(exportsPage);
        break;
    }
  }, [activeTab, productsPage, exportsPage, fetchProducts, fetchExports]);

  const handleInnerTabChange = (value: string) => {
    setActiveTab(value as InnerTabValue);
    if (value === "products") setProductsPage(1);
    if (value === "exports") setExportsPage(1);
  };

  const handleOuterTabChange = (value: string) => {
    setOuterTab(value as OuterTabValue);
    if (value === "edit" && warehouse) {
      form.reset({
        name: warehouse.name,
        address: warehouse.address ?? "",
        locationType: warehouse.locationType ?? "manual",
        lat: warehouse.lat ?? null,
        long: warehouse.long ?? null,
      });
      setUpdateError(null);
    }
  };

  const totalProductPages = Math.ceil(productsTotal / productsPageSize);
  const totalExportPages = Math.ceil(exportsTotal / exportsPageSize);

  // ── Loading state ──────────────────────────────────────
  if (warehouseLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Chargement du dépôt...
            </p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // ── Not found state ────────────────────────────────────
  if (warehouseNotFound) {
    return <NotFound />;
  }

  // ── Error state ────────────────────────────────────────
  if (warehouseError || !warehouse) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <Warehouse className="h-12 w-12 text-muted-foreground/40" />
          <div className="text-center">
            <h2 className="text-xl font-semibold text-foreground mb-1">
              Dépôt introuvable
            </h2>
            <p className="text-sm text-muted-foreground mb-4">
              {warehouseError ?? "Ce dépôt n'existe pas ou a été supprimé."}
            </p>
            <Button
              variant="outline"
              onClick={() => navigate("/config/warehouses")}
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Retour à la liste
            </Button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      {/* ── Back button ──────────────────────────────────── */}
      <div className="mb-6 flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={() => navigate("/config/warehouses")}
          className="gap-2 text-muted-foreground hover:text-foreground -ml-3"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux dépôts
        </Button>

        {canDeleteWarehouse && (
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setShowDeleteModal(true)}
            disabled={deleteLoading}
            className="gap-2"
          >
            {deleteLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
            Supprimer
          </Button>
        )}
      </div>

      {/* ── Header ───────────────────────────────────────── */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
            <Warehouse className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              {warehouse.name}
            </h1>
          </div>
        </div>
      </div>

      {/* ── Outer Tabs: Informations / Modifier ──────────── */}
      <Tabs
        value={outerTab}
        onValueChange={handleOuterTabChange}
        className="w-full"
      >
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="informations" className="gap-2">
            <Info className="h-4 w-4" />
            Informations
          </TabsTrigger>
          <TabsTrigger value="edit" className="gap-2">
            <UserRoundPen className="h-4 w-4" />
            Modifier
          </TabsTrigger>
        </TabsList>

        {/* ══════════════════════════════════════════════════
            TAB 1 — INFORMATIONS
            ══════════════════════════════════════════════════ */}
        <TabsContent value="informations" className="mt-6 space-y-6">
          {/* ── Inner Tabs: Produits / Sorties ──────────── */}
          <Tabs
            value={activeTab}
            onValueChange={handleInnerTabChange}
            className="w-full"
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="products" className="gap-2">
                <Package className="h-4 w-4" />
                Produits associés
              </TabsTrigger>
              <TabsTrigger value="exports" className="gap-2">
                <Truck className="h-4 w-4" />
                Sorties
              </TabsTrigger>
            </TabsList>

            {/* ── Products Tab ──────────────────────────── */}
            <TabsContent value="products" className="mt-6 space-y-4">
              {productsLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : products.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Package className="mx-auto h-8 w-8 mb-2 opacity-50" />
                  <p>Aucun produit associé à ce dépôt.</p>
                </div>
              ) : (
                <>
                  <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>
                            <div className="flex items-center gap-2">
                              <Hash className="h-3.5 w-3.5 text-muted-foreground" />
                              <span>Produit</span>
                            </div>
                          </TableHead>
                          <TableHead>
                            <div className="flex items-center gap-2">
                              <Warehouse className="h-3.5 w-3.5 text-muted-foreground" />
                              <span>Stock</span>
                            </div>
                          </TableHead>
                          <TableHead>
                            <div className="flex items-center gap-2">
                              <DollarSign className="h-3.5 w-3.5 text-muted-foreground" />
                              <span>Prix moyen</span>
                            </div>
                          </TableHead>
                          <TableHead>
                            <div className="flex items-center gap-2">
                              <Tags className="h-3.5 w-3.5 text-muted-foreground" />
                              <span>Catégorie</span>
                            </div>
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {products.map((product) => (
                          <TableRow
                            key={product.id}
                            className="cursor-pointer transition-colors hover:bg-muted/50"
                            onClick={() => navigate(`/product/${product.id}`)}
                          >
                            <TableCell className="font-medium">
                              {product.name}
                            </TableCell>
                            <TableCell>
                              <span
                                className={cn(
                                  "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium",
                                  Number(product.stock) <=
                                    Number(product.minimumStock)
                                    ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                                    : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
                                )}
                              >
                                {Number(product.stock).toLocaleString()}{" "}
                                {product.unit?.name ?? ""}
                              </span>
                            </TableCell>
                            <TableCell>
                              {Number(product.averagePrice).toLocaleString(
                                undefined,
                                {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                },
                              )}{" "}
                              DZD
                            </TableCell>
                            <TableCell>
                              {product.category?.name ?? "—"}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Products Pagination */}
                  {totalProductPages > 1 && (
                    <Pagination>
                      <PaginationContent>
                        <PaginationItem>
                          <PaginationPrevious
                            onClick={() =>
                              setProductsPage((p) => Math.max(1, p - 1))
                            }
                            className={cn(
                              productsPage === 1 &&
                                "pointer-events-none opacity-50",
                            )}
                          />
                        </PaginationItem>
                        {Array.from(
                          { length: totalProductPages },
                          (_, i) => i + 1,
                        ).map((page) => (
                          <PaginationItem key={page}>
                            <PaginationLink
                              onClick={() => setProductsPage(page)}
                              isActive={page === productsPage}
                            >
                              {page}
                            </PaginationLink>
                          </PaginationItem>
                        ))}
                        <PaginationItem>
                          <PaginationNext
                            onClick={() =>
                              setProductsPage((p) =>
                                Math.min(totalProductPages, p + 1),
                              )
                            }
                            className={cn(
                              productsPage === totalProductPages &&
                                "pointer-events-none opacity-50",
                            )}
                          />
                        </PaginationItem>
                      </PaginationContent>
                    </Pagination>
                  )}
                </>
              )}
            </TabsContent>

            {/* ── Exports Tab ───────────────────────────── */}
            <TabsContent value="exports" className="mt-6 space-y-4">
              {exportsLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : exports.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Truck className="mx-auto h-8 w-8 mb-2 opacity-50" />
                  <p>Aucune sortie trouvée pour ce dépôt.</p>
                </div>
              ) : (
                <>
                  <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>N° Sortie</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Statut</TableHead>
                          <TableHead>Articles</TableHead>
                          <TableHead>Magasinier</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {exports.map((exp) => {
                          const TypeIcon = EXPORT_TYPE_ICONS[exp.exportType];
                          return (
                            <TableRow
                              key={exp.id}
                              className="cursor-pointer transition-colors hover:bg-muted/50"
                              onClick={() =>
                                navigate(
                                  exp.confirmed
                                    ? `/exports/confirmed/${exp.id}`
                                    : `/exports/pending/${exp.id}`,
                                )
                              }
                            >
                              <TableCell className="font-medium">
                                #{exp.id}
                              </TableCell>
                              <TableCell className="whitespace-nowrap">
                                {format(parseISO(exp.date), "dd MMMM yyyy", {
                                  locale: fr,
                                })}
                              </TableCell>
                              <TableCell>
                                <span
                                  className={cn(
                                    "inline-flex items-center gap-1 rounded-full text-xs font-medium border",
                                    EXPORT_TYPE_BADGE_CLASSES[exp.exportType],
                                  )}
                                >
                                  <TypeIcon className="h-3 w-3" />
                                  {EXPORT_TYPE_LABELS[exp.exportType]}
                                </span>
                              </TableCell>
                              <TableCell>
                                <span
                                  className={cn(
                                    "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium",
                                    exp.confirmed
                                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                                      : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
                                  )}
                                >
                                  {exp.confirmed ? "Confirmé" : "En attente"}
                                </span>
                              </TableCell>
                              <TableCell>
                                {exp.exportItems?.length ?? 0} article(s)
                              </TableCell>
                              <TableCell>
                                {exp.account
                                  ? `${exp.account.firstname} ${exp.account.lastname}`
                                  : "—"}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Exports Pagination */}
                  {totalExportPages > 1 && (
                    <Pagination>
                      <PaginationContent>
                        <PaginationItem>
                          <PaginationPrevious
                            onClick={() =>
                              setExportsPage((p) => Math.max(1, p - 1))
                            }
                            className={cn(
                              exportsPage === 1 &&
                                "pointer-events-none opacity-50",
                            )}
                          />
                        </PaginationItem>
                        {Array.from(
                          { length: totalExportPages },
                          (_, i) => i + 1,
                        ).map((page) => (
                          <PaginationItem key={page}>
                            <PaginationLink
                              onClick={() => setExportsPage(page)}
                              isActive={page === exportsPage}
                            >
                              {page}
                            </PaginationLink>
                          </PaginationItem>
                        ))}
                        <PaginationItem>
                          <PaginationNext
                            onClick={() =>
                              setExportsPage((p) =>
                                Math.min(totalExportPages, p + 1),
                              )
                            }
                            className={cn(
                              exportsPage === totalExportPages &&
                                "pointer-events-none opacity-50",
                            )}
                          />
                        </PaginationItem>
                      </PaginationContent>
                    </Pagination>
                  )}
                </>
              )}
            </TabsContent>
          </Tabs>
        </TabsContent>

{/* ══════════════════════════════════════════════════
            TAB 2 — MODIFIER (update form)
            ═══════════════════════════════════════════════════ */}
        <TabsContent value="edit" className="mt-6 space-y-6">
          <div className="rounded-xl border border-border bg-card shadow-sm p-6">
            <h3 className="text-lg font-semibold text-foreground mb-6 flex items-center gap-2">
              <UserRoundPen className="h-5 w-5 text-primary" />
              Modifier les informations du dépôt
            </h3>

            <Form {...form}>
              <form
                id="update-warehouse-form"
                onSubmit={
                  canUpdateWarehouse
                    ? form.handleSubmit(onSubmit)
                    : (e) => e.preventDefault()
                }
                className="space-y-6"
              >
                {updateError && (
                  <StatusBanner
                    variant="danger"
                    title="Erreur"
                    description={updateError}
                  />
                )}

                <fieldset
                  disabled={updateLoading || !canUpdateWarehouse}
                  className="space-y-6"
                >
                  <div className="grid grid-cols-1 gap-6">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <Warehouse className="h-3.5 w-3.5 text-muted-foreground" />
                            Nom :
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Nom du dépôt"
                              disabled={updateLoading || !canUpdateWarehouse}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                    <FormField
                      control={form.control}
                      name="address"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            Adresse :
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
                              placeholder="Adresse du dépôt"
                              disabled={updateLoading || !canUpdateWarehouse}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                  <div className="flex items-center gap-3 pt-2">
                    <Button
                      type="submit"
                      disabled={updateLoading || !canUpdateWarehouse}
                      className="gap-2"
                    >
                      {updateLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <UserRoundPen className="h-4 w-4" />
                      )}
                      Enregistrer les modifications
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        resetUpdateForm();
                        setOuterTab("informations");
                      }}
                      disabled={updateLoading}
                    >
                      Annuler
                    </Button>
                  </div>
                </fieldset>
              </form>
            </Form>
          </div>
        </TabsContent>
      </Tabs>

      {/* ── Delete Confirmation Modal ────────────────────── */}
      <ConfirmDeleteModal
        title="Supprimer le dépôt"
        description={`Voulez-vous vraiment supprimer "${warehouse.name}" ? Cette action est irréversible.`}
        onOpenChange={setShowDeleteModal}
        onConfirm={handleDelete}
        open={showDeleteModal}
      />
    </DashboardLayout>
  );
}
