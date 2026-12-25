import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { NotFound } from "@/pages/NotFound";
import { isNotFoundError, isValidId } from "@/lib/api-error";
import { StatCard } from "@/components/dashboard/StatCard";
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
import { Label } from "@/components/ui/label";
import { StatusBanner } from "@/components/reusables/status-banner";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import {
  Building2,
  Phone,
  MapPin,
  Package,
  Truck,
  Loader2,
  ArrowLeft,
  Calendar as CalendarIcon,
  Warehouse,
  DollarSign,
  Hash,
  Trash2,
  Info,
  UserRoundPen,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { toast } from "sonner";
import {
  getSupplierById,
  getSupplierStats,
  deleteSupplier,
} from "@/services/supplier.service";
import { productClient } from "@/services/product.service";
import { findFilteredImports } from "@/services/import-export.service";
import { useUpdateSupplier } from "@/hooks/suppliers/updateSupplier.hook";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";
import type { SupplierModel } from "@/models/Supplier.model";
import type { Product } from "@/models/Product.model";
import type { ImportResponse } from "@/models/import-export.dtos";

type InnerTabValue = "products" | "imports";
type OuterTabValue = "informations" | "edit";

export function SupplierDetails() {
  const { id } = useParams<{ id: string }>();
  const supplierId = Number(id);
  const navigate = useNavigate();

  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canUpdateSupplier = permissionSet.has(PermissionName.UPDATE_SUPPLIER);
  const canDeleteSupplier = permissionSet.has(PermissionName.DELETE_SUPPLIER);

  // ── Supplier data ─────────────────────────────────────
  const [supplier, setSupplier] = useState<SupplierModel | null>(null);
  const [supplierLoading, setSupplierLoading] = useState(true);
  const [supplierError, setSupplierError] = useState<string | null>(null);
  const [supplierNotFound, setSupplierNotFound] = useState(false);

  // ── Stats ──────────────────────────────────────────────
  const [stats, setStats] = useState<{
    productCount: number;
    importCount: number;
  } | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  // ── Outer tab (informations / edit) ────────────────────
  const [outerTab, setOuterTab] = useState<OuterTabValue>("informations");

  // ── Inner tab (products / imports) ─────────────────────
  const [activeTab, setActiveTab] = useState<InnerTabValue>("products");

  // ── Products ───────────────────────────────────────────
  const [products, setProducts] = useState<Product[]>([]);
  const [productsTotal, setProductsTotal] = useState(0);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsPage, setProductsPage] = useState(1);
  const productsPageSize = 10;

  // ── Imports ────────────────────────────────────────────
  const [imports, setImports] = useState<ImportResponse[]>([]);
  const [importsTotal, setImportsTotal] = useState(0);
  const [importsLoading, setImportsLoading] = useState(false);
  const [importsPage, setImportsPage] = useState(1);
  const importsPageSize = 10;

  // ── Delete modal ───────────────────────────────────────
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // ── Update form hook ───────────────────────────────────
  const safeSupplier: SupplierModel = supplier ?? {
    id: 0,
    name: "",
    contact: "",
    address: "",
    locationType: "manual",
    lat: null,
    long: null,
    createdAt: "",
    updatedAt: "",
  };

  const {
    form,
    isLoading: updateLoading,
    error: updateError,
    onSubmit,
    reset: resetUpdateForm,
    setError: setUpdateError,
  } = useUpdateSupplier(safeSupplier, () => {
    // On success: refetch supplier data to show updated info
    fetchSupplier();
    setOuterTab("informations");
  });

  // ── Fetch supplier ─────────────────────────────────────
  const fetchSupplier = useCallback(async () => {
    if (!isValidId(supplierId)) {
      setSupplierNotFound(true);
      setSupplierLoading(false);
      return;
    }
    setSupplierNotFound(false);
    setSupplierLoading(true);
    setSupplierError(null);
    try {
      const response = await getSupplierById(supplierId);
      setSupplier(response.data);
    } catch (err: unknown) {
      if (isNotFoundError(err)) {
        setSupplierNotFound(true);
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : "Erreur lors du chargement du fournisseur";
      setSupplierError(message);
      toast.error("Impossible de charger le fournisseur", {
        description: message,
      });
    } finally {
      setSupplierLoading(false);
    }
  }, [supplierId]);

  // ── Fetch stats ────────────────────────────────────────
  const fetchStats = useCallback(async () => {
    if (!supplierId) return;
    setStatsLoading(true);
    try {
      const response = await getSupplierStats(supplierId);
      setStats(response.data);
    } catch {
      // Stats are non-critical — silently fail
      setStats(null);
    } finally {
      setStatsLoading(false);
    }
  }, [supplierId]);

  // ── Fetch products ─────────────────────────────────────
  const fetchProducts = useCallback(
    async (page: number) => {
      if (!supplierId) return;
      setProductsLoading(true);
      try {
        const response = await productClient.getFiltered({
          page,
          pageSize: productsPageSize,
          filters: { supplierId },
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
    [supplierId],
  );

  // ── Fetch imports ──────────────────────────────────────
  const fetchImports = useCallback(
    async (page: number) => {
      if (!supplierId) return;
      setImportsLoading(true);
      try {
        const response = await findFilteredImports({
          page,
          pageSize: importsPageSize,
          filters: { supplierId },
        });
        setImports(response.data.items);
        setImportsTotal(response.data.total);
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Erreur lors du chargement";
        toast.error("Erreur lors du chargement des imports", {
          description: message,
        });
      } finally {
        setImportsLoading(false);
      }
    },
    [supplierId],
  );

  // ── Handle delete ──────────────────────────────────────
  const handleDelete = async () => {
    if (!supplier) return;
    setDeleteLoading(true);
    try {
      await deleteSupplier(supplier.id);
      toast("Fournisseur supprimé avec succès");
      navigate("/suppliers");
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Erreur lors de la suppression du fournisseur";
      toast.error(message);
    } finally {
      setDeleteLoading(false);
      setShowDeleteModal(false);
    }
  };

  // ── Load on mount ──────────────────────────────────────
  useEffect(() => {
    fetchSupplier();
    fetchStats();
  }, [fetchSupplier, fetchStats]);

  // ── Load data when inner tab or page changes ───────────
  useEffect(() => {
    switch (activeTab) {
      case "products":
        fetchProducts(productsPage);
        break;
      case "imports":
        fetchImports(importsPage);
        break;
    }
  }, [activeTab, productsPage, importsPage, fetchProducts, fetchImports]);

  const handleInnerTabChange = (value: string) => {
    setActiveTab(value as InnerTabValue);
    if (value === "products") setProductsPage(1);
    if (value === "imports") setImportsPage(1);
  };

  const handleOuterTabChange = (value: string) => {
    setOuterTab(value as OuterTabValue);
    // Reset the update form when switching to edit tab
    if (value === "edit" && supplier) {
      form.reset({
        name: supplier.name,
        contact: supplier.contact,
        address: supplier.address ?? "",
        locationType: supplier.locationType ?? "manual",
        lat: supplier.lat ?? null,
        long: supplier.long ?? null,
      });
      setUpdateError(null);
    }
  };

  const totalProductPages = Math.ceil(productsTotal / productsPageSize);
  const totalImportPages = Math.ceil(importsTotal / importsPageSize);

  // ── Loading state ──────────────────────────────────────
  if (supplierLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Chargement du fournisseur...
            </p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // ── Not found state ────────────────────────────────────
  if (supplierNotFound) {
    return <NotFound />;
  }

  // ── Error state ────────────────────────────────────────
  if (supplierError || !supplier) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <Building2 className="h-12 w-12 text-muted-foreground/40" />
          <div className="text-center">
            <h2 className="text-xl font-semibold text-foreground mb-1">
              Fournisseur introuvable
            </h2>
            <p className="text-sm text-muted-foreground mb-4">
              {supplierError ??
                "Ce fournisseur n'existe pas ou a été supprimé."}
            </p>
            <Button
              variant="outline"
              onClick={() => navigate("/suppliers")}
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
          onClick={() => navigate("/suppliers")}
          className="gap-2 text-muted-foreground hover:text-foreground -ml-3"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux fournisseurs
        </Button>

        {/* Delete button — visible in both tabs */}
        {canDeleteSupplier && (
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
            <Building2 className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              {supplier.name}
            </h1>
            <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5" />
                {supplier.contact}
              </span>
              <span className="flex items-center gap-1.5">
                <CalendarIcon className="h-3.5 w-3.5" />
                Créé le{" "}
                {supplier.createdAt
                  ? format(parseISO(supplier.createdAt), "dd MMMM yyyy", {
                      locale: fr,
                    })
                  : "—"}
              </span>
            </div>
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
            TAB 1 — INFORMATIONS (current view)
            ══════════════════════════════════════════════════ */}
        <TabsContent value="informations" className="mt-6 space-y-6">
          {/* ── Stats Cards ──────────────────────────────── */}
          <div className="grid gap-4 md:grid-cols-2">
            <StatCard
              title="Produits associés"
              value={
                statsLoading ? "..." : stats ? String(stats.productCount) : "—"
              }
              icon={Package}
              delay={0}
            />
            <StatCard
              title="Imports"
              value={
                statsLoading ? "..." : stats ? String(stats.importCount) : "—"
              }
              icon={Truck}
              delay={0}
            />
          </div>

          {/* ── Inner Tabs: Produits / Imports ──────────── */}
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
              <TabsTrigger value="imports" className="gap-2">
                <Truck className="h-4 w-4" />
                Imports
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
                  <p>Aucun produit associé à ce fournisseur.</p>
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
                              <Package className="h-3.5 w-3.5 text-muted-foreground" />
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
                            <TableCell>
                              {product.category?.name ?? "—"}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Products Pagination */}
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
                </>
              )}
            </TabsContent>

            {/* ── Imports Tab ───────────────────────────── */}
            <TabsContent value="imports" className="mt-6 space-y-4">
              {importsLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : imports.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Truck className="mx-auto h-8 w-8 mb-2 opacity-50" />
                  <p>Aucun import trouvé pour ce fournisseur.</p>
                </div>
              ) : (
                <>
                  <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>N° Import</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead>Statut</TableHead>
                          <TableHead>Bon de commande</TableHead>
                          <TableHead>Bon de livraison</TableHead>
                          <TableHead>Articles</TableHead>
                          <TableHead>Magasinier</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {imports.map((imp) => (
                          <TableRow
                            key={imp.id}
                            className="cursor-pointer transition-colors hover:bg-muted/50"
                            onClick={() =>
                              navigate(
                                imp.confirmed
                                  ? `/imports/confirmed/${imp.id}`
                                  : `/imports/pending/${imp.id}`,
                              )
                            }
                          >
                            <TableCell className="font-medium">
                              #{imp.id}
                            </TableCell>
                            <TableCell className="whitespace-nowrap">
                              {format(parseISO(imp.date), "dd MMMM yyyy", {
                                locale: fr,
                              })}
                            </TableCell>
                            <TableCell>
                              <span
                                className={cn(
                                  "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium",
                                  imp.confirmed
                                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                                    : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
                                )}
                              >
                                {imp.confirmed ? "Confirmé" : "En attente"}
                              </span>
                            </TableCell>
                            <TableCell className="max-w-[150px] truncate">
                              {imp.bonDeCommande || "—"}
                            </TableCell>
                            <TableCell className="max-w-[150px] truncate">
                              {imp.bonDeLivraison || "—"}
                            </TableCell>
                            <TableCell>
                              {imp.importItems?.length ?? 0} article(s)
                            </TableCell>
                            <TableCell>
                              {imp.account
                                ? `${imp.account.firstname} ${imp.account.lastname}`
                                : "—"}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Imports Pagination */}
                  <Pagination>
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious
                          onClick={() =>
                            setImportsPage((p) => Math.max(1, p - 1))
                          }
                          className={cn(
                            importsPage === 1 &&
                              "pointer-events-none opacity-50",
                          )}
                        />
                      </PaginationItem>
                      {Array.from(
                        { length: totalImportPages },
                        (_, i) => i + 1,
                      ).map((page) => (
                        <PaginationItem key={page}>
                          <PaginationLink
                            onClick={() => setImportsPage(page)}
                            isActive={page === importsPage}
                          >
                            {page}
                          </PaginationLink>
                        </PaginationItem>
                      ))}
                      <PaginationItem>
                        <PaginationNext
                          onClick={() =>
                            setImportsPage((p) =>
                              Math.min(totalImportPages, p + 1),
                            )
                          }
                          className={cn(
                            importsPage === totalImportPages &&
                              "pointer-events-none opacity-50",
                          )}
                        />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                </>
              )}
            </TabsContent>
          </Tabs>
        </TabsContent>

        {/* ══════════════════════════════════════════════════
            TAB 2 — MODIFIER (update form)
            ══════════════════════════════════════════════════ */}
        <TabsContent value="edit" className="mt-6 space-y-6">
          <div className="rounded-xl border border-border bg-card shadow-sm p-6">
            <h3 className="text-lg font-semibold text-foreground mb-6 flex items-center gap-2">
              <UserRoundPen className="h-5 w-5 text-primary" />
              Modifier les informations du fournisseur
            </h3>

            <Form {...form}>
              <form
                id="update-supplier-form"
                onSubmit={
                  canUpdateSupplier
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
                  disabled={updateLoading || !canUpdateSupplier}
                  className="space-y-6"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <User className="h-3.5 w-3.5 text-muted-foreground" />
                            Nom :
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Nom du fournisseur"
                              disabled={updateLoading || !canUpdateSupplier}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="contact"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                            Contact :
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Contact du fournisseur"
                              disabled={updateLoading || !canUpdateSupplier}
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
                          <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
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
                            placeholder="Adresse du fournisseur"
                            disabled={updateLoading || !canUpdateSupplier}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex items-center gap-3 pt-2">
                    <Button
                      type="submit"
                      disabled={updateLoading || !canUpdateSupplier}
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
        title="Supprimer le fournisseur"
        description={`Voulez-vous vraiment supprimer "${supplier.name}" ? Cette action est irréversible.`}
        onOpenChange={setShowDeleteModal}
        onConfirm={handleDelete}
        open={showDeleteModal}
      />
    </DashboardLayout>
  );
}
