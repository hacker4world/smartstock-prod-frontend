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
  CustomSelect,
  IconSelectOption,
} from "@/components/reusables/CustomSelect";
import {
  FolderTree,
  Loader2,
  ArrowLeft,
  Trash2,
  UserRoundPen,
  Layers,
  Tag,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  getSubfamilyById,
  deleteSubfamily,
} from "@/services/subfamily.service";
import { getFilteredCategories } from "@/services/category.service";
import { useSubfamilyDetails } from "@/hooks/subfamilies/useSubfamilyDetails";
import {
  mapToSubfamilyModel,
  type SubfamilyModel,
} from "@/models/Subfamily.model";
import {
  mapToCategoryModel,
  type CategoryModel,
} from "@/models/Category.model";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";

type TabValue = "categories" | "edit";

export function SubfamilyDetails() {
  const { id } = useParams<{ id: string }>();
  const subfamilyId = Number(id);
  const navigate = useNavigate();

  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canUpdateSubfamily = permissionSet.has(PermissionName.UPDATE_SUBFAMILY);
  const canDeleteSubfamily = permissionSet.has(PermissionName.DELETE_SUBFAMILY);

  // ── Subfamily data ──────────────────────────────────
  const [subfamily, setSubfamily] = useState<SubfamilyModel | null>(null);
  const [subfamilyLoading, setSubfamilyLoading] = useState(true);
  const [subfamilyError, setSubfamilyError] = useState<string | null>(null);
  const [subfamilyNotFound, setSubfamilyNotFound] = useState(false);

  // ── Tab state ───────────────────────────────────────
  const [activeTab, setActiveTab] = useState<TabValue>("categories");

  // ── Categories ──────────────────────────────────────
  const [categories, setCategories] = useState<CategoryModel[]>([]);
  const [categoriesTotal, setCategoriesTotal] = useState(0);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [categoriesPage, setCategoriesPage] = useState(1);
  const categoriesPageSize = 10;

  // ── Delete modal ────────────────────────────────────
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // ── Update form hook ────────────────────────────────
  const safeSubfamily: SubfamilyModel = subfamily ?? {
    id: 0,
    name: "",
    createdAt: "",
    updatedAt: "",
  };

  const {
    form,
    isLoading: updateLoading,
    error: updateError,
    familyOptions,
    loadingFamilies,
    familyError,
    hasMoreFamilies,
    loadingMoreFamilies,
    handleFamilyOpen,
    handleFamilySearch,
    handleFamilyLoadMore,
    onSubmit,
    reset: resetUpdateForm,
    setError: setUpdateError,
  } = useSubfamilyDetails(safeSubfamily, () => {
    fetchSubfamily();
    setActiveTab("categories");
  });

  // ── Fetch subfamily ─────────────────────────────────
  const fetchSubfamily = useCallback(async () => {
    if (!isValidId(subfamilyId)) {
      setSubfamilyNotFound(true);
      setSubfamilyLoading(false);
      return;
    }
    setSubfamilyNotFound(false);
    setSubfamilyLoading(true);
    setSubfamilyError(null);
    try {
      const response = await getSubfamilyById(subfamilyId);
      setSubfamily(mapToSubfamilyModel(response.data));
    } catch (err: unknown) {
      if (isNotFoundError(err)) {
        setSubfamilyNotFound(true);
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : "Erreur lors du chargement de la sous-famille";
      setSubfamilyError(message);
      toast.error("Impossible de charger la sous-famille", {
        description: message,
      });
    } finally {
      setSubfamilyLoading(false);
    }
  }, [subfamilyId]);

  // ── Fetch categories ────────────────────────────────
  const fetchCategories = useCallback(
    async (page: number) => {
      if (!subfamilyId) return;
      setCategoriesLoading(true);
      try {
        const response = await getFilteredCategories({
          page,
          pageSize: categoriesPageSize,
          filters: { subfamilyId },
        });
        const { items, total } = response.data;
        setCategories(items.map(mapToCategoryModel));
        setCategoriesTotal(total);
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Erreur lors du chargement";
        toast.error("Erreur lors du chargement des catégories", {
          description: message,
        });
      } finally {
        setCategoriesLoading(false);
      }
    },
    [subfamilyId],
  );

  // ── Handle delete ───────────────────────────────────
  const handleDelete = async () => {
    if (!subfamily) return;
    setDeleteLoading(true);
    try {
      await deleteSubfamily(subfamily.id);
      toast("Sous-famille supprimée avec succès");
      navigate("/classement/subfamilies");
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Erreur lors de la suppression de la sous-famille";
      toast.error(message);
    } finally {
      setDeleteLoading(false);
      setShowDeleteModal(false);
    }
  };

  // ── Load on mount ───────────────────────────────────
  useEffect(() => {
    fetchSubfamily();
  }, [fetchSubfamily]);

  // ── Load categories when tab/page changes ───────────
  useEffect(() => {
    if (activeTab === "categories") {
      fetchCategories(categoriesPage);
    }
  }, [activeTab, categoriesPage, fetchCategories]);

  const handleTabChange = (value: string) => {
    setActiveTab(value as TabValue);
    if (value === "categories") setCategoriesPage(1);
    if (value === "edit" && subfamily) {
      form.reset({
        name: subfamily.name,
        familyId: subfamily.familyId?.toString() ?? "",
      });
      setUpdateError(null);
    }
  };

  const totalCategoryPages = Math.ceil(categoriesTotal / categoriesPageSize);

  // ── Loading state ───────────────────────────────────
  if (subfamilyLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Chargement de la sous-famille...
            </p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // ── Not found state ─────────────────────────────────
  if (subfamilyNotFound) {
    return <NotFound />;
  }

  // ── Error state ─────────────────────────────────────
  if (subfamilyError || !subfamily) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <FolderTree className="h-12 w-12 text-muted-foreground/40" />
          <div className="text-center">
            <h2 className="text-xl font-semibold text-foreground mb-1">
              Sous-famille introuvable
            </h2>
            <p className="text-sm text-muted-foreground mb-4">
              {subfamilyError ??
                "Cette sous-famille n'existe pas ou a été supprimée."}
            </p>
            <Button
              variant="outline"
              onClick={() => navigate("/classement/subfamilies")}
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
      {/* ── Back button ───────────────────────────────── */}
      <div className="mb-6 flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={() => navigate("/classement/subfamilies")}
          className="gap-2 text-muted-foreground hover:text-foreground -ml-3"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux sous-familles
        </Button>

        {canDeleteSubfamily && (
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

      {/* ── Header ────────────────────────────────────── */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
            <FolderTree className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              {subfamily.name}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {categoriesTotal} catégorie
              {categoriesTotal !== 1 ? "s" : ""} associée
              {categoriesTotal !== 1 ? "s" : ""}
            </p>
          </div>
        </div>
      </div>

      {/* ── Tabs: Catégories / Modifier ───────────────── */}
      <Tabs
        value={activeTab}
        onValueChange={handleTabChange}
        className="w-full"
      >
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="categories" className="gap-2">
            <Tag className="h-4 w-4" />
            Catégories
          </TabsTrigger>
          <TabsTrigger value="edit" className="gap-2">
            <UserRoundPen className="h-4 w-4" />
            Modifier
          </TabsTrigger>
        </TabsList>

        {/* ════════════════════════════════════════════════
            TAB 1 — CATÉGORIES
            ════════════════════════════════════════════════ */}
        <TabsContent value="categories" className="mt-6 space-y-4">
          {categoriesLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : categories.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Tag className="mx-auto h-8 w-8 mb-2 opacity-50" />
              <p>Aucune catégorie associée à cette sous-famille.</p>
            </div>
          ) : (
            <>
              <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>
                        <div className="flex items-center gap-2">
                          <FolderTree className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>Nom</span>
                        </div>
                      </TableHead>
                      <TableHead>
                        <div className="flex items-center gap-2">
                          <Layers className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>Sous-famille</span>
                        </div>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {categories.map((category) => (
                      <TableRow
                        key={category.id}
                        className="transition-colors hover:bg-muted/50"
                      >
                        <TableCell className="font-medium">
                          {category.name}
                        </TableCell>
                        <TableCell>
                          <span className="text-muted-foreground">
                            {category.subfamilyName || subfamily.name}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {totalCategoryPages > 1 && (
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        onClick={() =>
                          setCategoriesPage((p) => Math.max(1, p - 1))
                        }
                        className={cn(
                          categoriesPage === 1 &&
                            "pointer-events-none opacity-50",
                        )}
                      />
                    </PaginationItem>
                    {Array.from(
                      { length: totalCategoryPages },
                      (_, i) => i + 1,
                    ).map((page) => (
                      <PaginationItem key={page}>
                        <PaginationLink
                          onClick={() => setCategoriesPage(page)}
                          isActive={page === categoriesPage}
                        >
                          {page}
                        </PaginationLink>
                      </PaginationItem>
                    ))}
                    <PaginationItem>
                      <PaginationNext
                        onClick={() =>
                          setCategoriesPage((p) =>
                            Math.min(totalCategoryPages, p + 1),
                          )
                        }
                        className={cn(
                          categoriesPage === totalCategoryPages &&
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

{/* ════════════════════════════════════════════════
            TAB 2 — MODIFIER
            ═════════════════════════════════════════════════ */}
        <TabsContent value="edit" className="mt-6 space-y-6">
          <div className="rounded-xl border border-border bg-card shadow-sm p-6">
            <h3 className="text-lg font-semibold text-foreground mb-6 flex items-center gap-2">
              <UserRoundPen className="h-5 w-5 text-primary" />
              Modifier la sous-famille
            </h3>

            {updateError && (
              <StatusBanner
                variant="danger"
                title="Erreur"
                description={updateError}
              />
            )}

            <Form {...form}>
              <form
                id="update-subfamily-form"
                onSubmit={
                  canUpdateSubfamily
                    ? form.handleSubmit(onSubmit)
                    : (e) => e.preventDefault()
                }
                className="space-y-6"
              >
                <fieldset
                  disabled={updateLoading || !canUpdateSubfamily}
                  className="space-y-6"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <FolderTree className="h-3.5 w-3.5 text-muted-foreground" />
                            Nom :
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Nom de la sous-famille"
                              disabled={updateLoading || !canUpdateSubfamily}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="familyId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <Layers className="h-3.5 w-3.5 text-muted-foreground" />
                            Famille :
                          </FormLabel>
                          <FormControl>
                            <CustomSelect
                              options={familyOptions}
                              value={field.value ? Number(field.value) : ""}
                              onValueChange={(val) =>
                                field.onChange(String(val))
                              }
                              onOpen={handleFamilyOpen}
                              onSearch={handleFamilySearch}
                              hasMore={hasMoreFamilies}
                              isLoadingMore={loadingMoreFamilies}
                              isLoading={loadingFamilies}
                              error={familyError}
                              onLoadMore={handleFamilyLoadMore}
                              placeholder={
                                loadingFamilies
                                  ? "Chargement des familles..."
                                  : "Sélectionner une famille"
                              }
                              searchable
                              disabled={updateLoading || loadingFamilies || !canUpdateSubfamily}
                            />
                          </FormControl>
                          {familyError && (
                            <p className="text-sm font-medium text-destructive mt-1">
                              {familyError}
                            </p>
                          )}
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <Button
                      type="submit"
                      disabled={updateLoading || !canUpdateSubfamily}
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
                        setActiveTab("categories");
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

      {/* ── Delete Confirmation Modal ─────────────────── */}
      <ConfirmDeleteModal
        title="Supprimer la sous-famille"
        description={`Voulez-vous vraiment supprimer "${subfamily.name}" ? Cette action est irréversible.`}
        onOpenChange={setShowDeleteModal}
        onConfirm={handleDelete}
        open={showDeleteModal}
      />
    </DashboardLayout>
  );
}
