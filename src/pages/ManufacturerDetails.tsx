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
import { StatusBanner } from "@/components/reusables/status-banner";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import {
  Building2,
  Phone,
  Truck,
  Loader2,
  ArrowLeft,
  Calendar as CalendarIcon,
  MapPin,
  Trash2,
  UserRoundPen,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { toast } from "sonner";
import {
  getManufacturerById,
  getManufacturerStats,
  deleteManufacturer,
} from "@/services/manufacturer.service";
import { findFilteredImports } from "@/services/import-export.service";
import { useUpdateManufacturer } from "@/hooks/manufacturers/updateManufacturer.hook";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";
import type { ManufacturerModel } from "@/models/Manufacturer.model";
import type { ImportResponse } from "@/models/import-export.dtos";

type TabValue = "imports" | "edit";

export function ManufacturerDetails() {
  const { id } = useParams<{ id: string }>();
  const manufacturerId = Number(id);
  const navigate = useNavigate();

  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canUpdateManufacturer = permissionSet.has(
    PermissionName.UPDATE_MANUFACTURER,
  );
  const canDeleteManufacturer = permissionSet.has(
    PermissionName.DELETE_MANUFACTURER,
  );

  // ── Manufacturer data ──────────────────────────────────
  const [manufacturer, setManufacturer] = useState<ManufacturerModel | null>(
    null,
  );
  const [manufacturerLoading, setManufacturerLoading] = useState(true);
  const [manufacturerError, setManufacturerError] = useState<string | null>(
    null,
  );
  const [manufacturerNotFound, setManufacturerNotFound] = useState(false);

  // ── Stats ──────────────────────────────────────────────
  const [stats, setStats] = useState<{ importCount: number } | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  // ── Tabs ───────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState<TabValue>("imports");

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
  const safeManufacturer: ManufacturerModel = manufacturer ?? {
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
  } = useUpdateManufacturer(safeManufacturer, () => {
    // On success: refetch manufacturer data and switch to imports tab
    fetchManufacturer();
    fetchStats();
    setActiveTab("imports");
  });

  // ── Fetch manufacturer ─────────────────────────────────
  const fetchManufacturer = useCallback(async () => {
    if (!isValidId(manufacturerId)) {
      setManufacturerNotFound(true);
      setManufacturerLoading(false);
      return;
    }
    setManufacturerNotFound(false);
    setManufacturerLoading(true);
    setManufacturerError(null);
    try {
      const response = await getManufacturerById(manufacturerId);
      setManufacturer(response.data);
    } catch (err: unknown) {
      if (isNotFoundError(err)) {
        setManufacturerNotFound(true);
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : "Erreur lors du chargement du fabricant";
      setManufacturerError(message);
      toast.error("Impossible de charger le fabricant", {
        description: message,
      });
    } finally {
      setManufacturerLoading(false);
    }
  }, [manufacturerId]);

  // ── Fetch stats ────────────────────────────────────────
  const fetchStats = useCallback(async () => {
    if (!manufacturerId) return;
    setStatsLoading(true);
    try {
      const response = await getManufacturerStats(manufacturerId);
      setStats(response.data);
    } catch {
      setStats(null);
    } finally {
      setStatsLoading(false);
    }
  }, [manufacturerId]);

  // ── Fetch imports ──────────────────────────────────────
  const fetchImports = useCallback(
    async (page: number) => {
      if (!manufacturerId) return;
      setImportsLoading(true);
      try {
        const response = await findFilteredImports({
          page,
          pageSize: importsPageSize,
          filters: { manufacturerId },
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
    [manufacturerId],
  );

  // ── Handle delete ──────────────────────────────────────
  const handleDelete = async () => {
    if (!manufacturer) return;
    setDeleteLoading(true);
    try {
      await deleteManufacturer(manufacturer.id);
      toast("Fabricant supprimé avec succès");
      navigate("/manufacturers");
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Erreur lors de la suppression du fabricant";
      toast.error(message);
    } finally {
      setDeleteLoading(false);
      setShowDeleteModal(false);
    }
  };

  // ── Load on mount ──────────────────────────────────────
  useEffect(() => {
    fetchManufacturer();
    fetchStats();
  }, [fetchManufacturer, fetchStats]);

  // ── Load imports when tab or page changes ──────────────
  useEffect(() => {
    if (activeTab === "imports") {
      fetchImports(importsPage);
    }
  }, [activeTab, importsPage, fetchImports]);

  const handleTabChange = (value: string) => {
    setActiveTab(value as TabValue);
    if (value === "imports") setImportsPage(1);
    // Reset update form when switching to edit tab
    if (value === "edit" && manufacturer) {
      form.reset({
        name: manufacturer.name,
        address: manufacturer.address ?? "",
        locationType: manufacturer.locationType ?? "manual",
        lat: manufacturer.lat ?? null,
        long: manufacturer.long ?? null,
        contact: manufacturer.contact ?? "",
      });
      setUpdateError(null);
    }
  };

  const totalImportPages = Math.ceil(importsTotal / importsPageSize);

  // ── Loading state ──────────────────────────────────────
  if (manufacturerLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Chargement du fabricant...
            </p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // ── Not found state ────────────────────────────────────
  if (manufacturerNotFound) {
    return <NotFound />;
  }

  // ── Error state ────────────────────────────────────────
  if (manufacturerError || !manufacturer) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <Building2 className="h-12 w-12 text-muted-foreground/40" />
          <div className="text-center">
            <h2 className="text-xl font-semibold text-foreground mb-1">
              Fabricant introuvable
            </h2>
            <p className="text-sm text-muted-foreground mb-4">
              {manufacturerError ??
                "Ce fabricant n'existe pas ou a été supprimé."}
            </p>
            <Button
              variant="outline"
              onClick={() => navigate("/manufacturers")}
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
          onClick={() => navigate("/manufacturers")}
          className="gap-2 text-muted-foreground hover:text-foreground -ml-3"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux fabricants
        </Button>

        {/* Delete button */}
        {canDeleteManufacturer && (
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
              {manufacturer.name}
            </h1>
            <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
              {manufacturer.address && (
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" />
                  {manufacturer.address}
                </span>
              )}
              {manufacturer.contact && (
                <span className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5" />
                  {manufacturer.contact}
                </span>
              )}
              <span className="flex items-center gap-1.5">
                <CalendarIcon className="h-3.5 w-3.5" />
                Créé le{" "}
                {manufacturer.createdAt
                  ? format(parseISO(manufacturer.createdAt), "dd MMMM yyyy", {
                      locale: fr,
                    })
                  : "—"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Stats Cards ──────────────────────────────────── */}
      <div className="mb-6 grid gap-4 md:grid-cols-1 max-w-sm">
        <StatCard
          title="Imports associés"
          value={statsLoading ? "..." : stats ? String(stats.importCount) : "—"}
          icon={Truck}
          delay={0}
        />
      </div>

      {/* ── Tabs: Imports / Modifier ─────────────────────── */}
      <Tabs
        value={activeTab}
        onValueChange={handleTabChange}
        className="w-full"
      >
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="imports" className="gap-2">
            <Truck className="h-4 w-4" />
            Imports
          </TabsTrigger>
          <TabsTrigger value="edit" className="gap-2">
            <UserRoundPen className="h-4 w-4" />
            Modifier
          </TabsTrigger>
        </TabsList>

        {/* ══════════════════════════════════════════════════
            TAB 1 — IMPORTS
            ══════════════════════════════════════════════════ */}
        <TabsContent value="imports" className="mt-6 space-y-4">
          {importsLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : imports.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Truck className="mx-auto h-8 w-8 mb-2 opacity-50" />
              <p>Aucun import trouvé pour ce fabricant.</p>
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
                        <TableCell className="font-medium">#{imp.id}</TableCell>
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
                      onClick={() => setImportsPage((p) => Math.max(1, p - 1))}
                      className={cn(
                        importsPage === 1 && "pointer-events-none opacity-50",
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
                        setImportsPage((p) => Math.min(totalImportPages, p + 1))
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

        {/* ══════════════════════════════════════════════════
            TAB 2 — MODIFIER (update form)
            ══════════════════════════════════════════════════ */}
        <TabsContent value="edit" className="mt-6 space-y-6">
          <div className="rounded-xl border border-border bg-card shadow-sm p-6">
            <h3 className="text-lg font-semibold text-foreground mb-6 flex items-center gap-2">
              <UserRoundPen className="h-5 w-5 text-primary" />
              Modifier les informations du fabricant
            </h3>

            <Form {...form}>
              <form
                id="update-manufacturer-form"
                onSubmit={
                  canUpdateManufacturer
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
                  disabled={updateLoading || !canUpdateManufacturer}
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
                              placeholder="Nom du fabricant"
                              disabled={updateLoading || !canUpdateManufacturer}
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
                              placeholder="Contact du fabricant"
                              disabled={updateLoading || !canUpdateManufacturer}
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
                            placeholder="Adresse du fabricant"
                            disabled={updateLoading || !canUpdateManufacturer}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex items-center gap-3 pt-2">
                    <Button
                      type="submit"
                      disabled={updateLoading || !canUpdateManufacturer}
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
                        setActiveTab("imports");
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
        title="Supprimer le fabricant"
        description={`Voulez-vous vraiment supprimer "${manufacturer.name}" ? Cette action est irréversible.`}
        onOpenChange={setShowDeleteModal}
        onConfirm={handleDelete}
        open={showDeleteModal}
      />
    </DashboardLayout>
  );
}
