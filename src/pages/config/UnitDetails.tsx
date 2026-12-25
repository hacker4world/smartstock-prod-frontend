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
import { StatusBanner } from "@/components/reusables/status-banner";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import {
  Ruler,
  Package,
  Loader2,
  ArrowLeft,
  Info,
  UserRoundPen,
  Trash2,
  Hash,
  DollarSign,
  Warehouse,
  Tags,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { getUnitById, deleteUnit } from "@/services/unit.service";
import { productClient } from "@/services/product.service";
import { useUpdateUnit } from "@/hooks/units/updateUnit.hook";
import type { UnitModel } from "@/models/Unit.model";
import type { Product } from "@/models/Product.model";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";

type OuterTabValue = "informations" | "edit";

export function UnitDetails() {
  const { id } = useParams<{ id: string }>();
  const unitId = Number(id);
  const navigate = useNavigate();

  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canUpdateUnit = permissionSet.has(PermissionName.UPDATE_UNIT);
  const canDeleteUnit = permissionSet.has(PermissionName.DELETE_UNIT);

  // ── Unit data ──────────────────────────────────────────
  const [unit, setUnit] = useState<UnitModel | null>(null);
  const [unitLoading, setUnitLoading] = useState(true);
  const [unitError, setUnitError] = useState<string | null>(null);
  const [unitNotFound, setUnitNotFound] = useState(false);

  // ── Outer tab ──────────────────────────────────────────
  const [outerTab, setOuterTab] = useState<OuterTabValue>("informations");

  // ── Products ───────────────────────────────────────────
  const [products, setProducts] = useState<Product[]>([]);
  const [productsTotal, setProductsTotal] = useState(0);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsPage, setProductsPage] = useState(1);
  const productsPageSize = 10;

  // ── Delete modal ───────────────────────────────────────
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // ── Update form hook ───────────────────────────────────
  const safeUnit: UnitModel = unit ?? {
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
  } = useUpdateUnit(safeUnit, () => {
    fetchUnit();
    setOuterTab("informations");
  });

  // ── Fetch unit ─────────────────────────────────────────
  const fetchUnit = useCallback(async () => {
    if (!isValidId(unitId)) {
      setUnitNotFound(true);
      setUnitLoading(false);
      return;
    }
    setUnitNotFound(false);
    setUnitLoading(true);
    setUnitError(null);
    try {
      const response = await getUnitById(unitId);
      setUnit(response.data);
    } catch (err: unknown) {
      if (isNotFoundError(err)) {
        setUnitNotFound(true);
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : "Erreur lors du chargement de l'unité";
      setUnitError(message);
      toast.error("Impossible de charger l'unité", {
        description: message,
      });
    } finally {
      setUnitLoading(false);
    }
  }, [unitId]);

  // ── Fetch products ─────────────────────────────────────
  const fetchProducts = useCallback(
    async (page: number) => {
      if (!unitId) return;
      setProductsLoading(true);
      try {
        const response = await productClient.getFiltered({
          page,
          pageSize: productsPageSize,
          filters: { unitId },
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
    [unitId],
  );

  // ── Handle delete ──────────────────────────────────────
  const handleDelete = async () => {
    if (!unit) return;
    setDeleteLoading(true);
    try {
      await deleteUnit(unit.id);
      toast("Unité supprimée avec succès");
      navigate("/config/units");
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Erreur lors de la suppression de l'unité";
      toast.error(message);
    } finally {
      setDeleteLoading(false);
      setShowDeleteModal(false);
    }
  };

  // ── Load on mount ──────────────────────────────────────
  useEffect(() => {
    fetchUnit();
  }, [fetchUnit]);

  // ── Load products when page changes ────────────────────
  useEffect(() => {
    fetchProducts(productsPage);
  }, [productsPage, fetchProducts]);

  const handleOuterTabChange = (value: string) => {
    setOuterTab(value as OuterTabValue);
    if (value === "edit" && unit) {
      form.reset({ name: unit.name });
      setUpdateError(null);
    }
  };

  const totalProductPages = Math.ceil(productsTotal / productsPageSize);

  // ── Loading state ──────────────────────────────────────
  if (unitLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Chargement de l'unité...
            </p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // ── Not found state ────────────────────────────────────
  if (unitNotFound) {
    return <NotFound />;
  }

  // ── Error state ────────────────────────────────────────
  if (unitError || !unit) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <Ruler className="h-12 w-12 text-muted-foreground/40" />
          <div className="text-center">
            <h2 className="text-xl font-semibold text-foreground mb-1">
              Unité introuvable
            </h2>
            <p className="text-sm text-muted-foreground mb-4">
              {unitError ?? "Cette unité n'existe pas ou a été supprimée."}
            </p>
            <Button
              variant="outline"
              onClick={() => navigate("/config/units")}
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
          onClick={() => navigate("/config/units")}
          className="gap-2 text-muted-foreground hover:text-foreground -ml-3"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux unités
        </Button>

        {canDeleteUnit && (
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
            <Ruler className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              {unit.name}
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

        {/* ═══ TAB 1 — INFORMATIONS ═══ */}
        <TabsContent value="informations" className="mt-6 space-y-6">
          {/* ── Products ──────────────────────────── */}
          {productsLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Package className="mx-auto h-8 w-8 mb-2 opacity-50" />
              <p>Aucun produit associé à cette unité.</p>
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
                          <Warehouse className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>Dépôt</span>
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
                          {product.warehouseStocks
                            ?.map((entry) => entry.warehouse?.name)
                            .filter(Boolean)
                            .join(", ") || "—"}
                        </TableCell>
                        <TableCell>{product.category?.name ?? "—"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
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

        {/* ═══ TAB 2 — MODIFIER ═══ */}
        <TabsContent value="edit" className="mt-6 space-y-6">
          <div className="rounded-xl border border-border bg-card shadow-sm p-6">
            <h3 className="text-lg font-semibold text-foreground mb-6 flex items-center gap-2">
              <UserRoundPen className="h-5 w-5 text-primary" />
              Modifier les informations de l'unité
            </h3>

            <Form {...form}>
              <form
                id="update-unit-form"
                onSubmit={
                  canUpdateUnit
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
                  disabled={updateLoading || !canUpdateUnit}
                  className="space-y-6"
                >
                  <div className="grid grid-cols-1 gap-6">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <Ruler className="h-3.5 w-3.5 text-muted-foreground" />
                            Nom :
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Nom de l'unité"
                              disabled={updateLoading || !canUpdateUnit}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <Button
                      type="submit"
                      disabled={updateLoading || !canUpdateUnit}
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
        title="Supprimer l'unité"
        description={`Voulez-vous vraiment supprimer "${unit.name}" ? Cette action est irréversible.`}
        onOpenChange={setShowDeleteModal}
        onConfirm={handleDelete}
        open={showDeleteModal}
      />
    </DashboardLayout>
  );
}
