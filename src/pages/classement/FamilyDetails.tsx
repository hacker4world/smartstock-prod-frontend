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
  FolderTree,
  Loader2,
  ArrowLeft,
  Trash2,
  UserRoundPen,
  Layers,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { getFamilyById, deleteFamily } from "@/services/family.service";
import { getFilteredSubfamilies } from "@/services/subfamily.service";
import { useUpdateFamily } from "@/hooks/families/updateFamily.hook";
import { mapToSubfamilyModel } from "@/models/Subfamily.model";
import type { Family } from "@/models/family.model";
import type { SubfamilyModel } from "@/models/Subfamily.model";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";

type TabValue = "subfamilies" | "edit";

export function FamilyDetails() {
  const { id } = useParams<{ id: string }>();
  const familyId = Number(id);
  const navigate = useNavigate();

  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canUpdateFamily = permissionSet.has(PermissionName.UPDATE_FAMILY);
  const canDeleteFamily = permissionSet.has(PermissionName.DELETE_FAMILY);

  // ── Family data ─────────────────────────────────────
  const [family, setFamily] = useState<Family | null>(null);
  const [familyLoading, setFamilyLoading] = useState(true);
  const [familyError, setFamilyError] = useState<string | null>(null);
  const [familyNotFound, setFamilyNotFound] = useState(false);

  // ── Tab state ───────────────────────────────────────
  const [activeTab, setActiveTab] = useState<TabValue>("subfamilies");

  // ── Subfamilies ─────────────────────────────────────
  const [subfamilies, setSubfamilies] = useState<SubfamilyModel[]>([]);
  const [subfamiliesTotal, setSubfamiliesTotal] = useState(0);
  const [subfamiliesLoading, setSubfamiliesLoading] = useState(false);
  const [subfamiliesPage, setSubfamiliesPage] = useState(1);
  const subfamiliesPageSize = 10;

  // ── Delete modal ────────────────────────────────────
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // ── Update form hook ────────────────────────────────
  const safeFamily: Family = family ?? {
    id: 0,
    name: "",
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
  } = useUpdateFamily(safeFamily, () => {
    fetchFamily();
    setActiveTab("subfamilies");
  });

  // ── Fetch family ────────────────────────────────────
  const fetchFamily = useCallback(async () => {
    if (!isValidId(familyId)) {
      setFamilyNotFound(true);
      setFamilyLoading(false);
      return;
    }
    setFamilyNotFound(false);
    setFamilyLoading(true);
    setFamilyError(null);
    try {
      const response = await getFamilyById(familyId);
      setFamily(response.data);
    } catch (err: unknown) {
      if (isNotFoundError(err)) {
        setFamilyNotFound(true);
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : "Erreur lors du chargement de la famille";
      setFamilyError(message);
      toast.error("Impossible de charger la famille", {
        description: message,
      });
    } finally {
      setFamilyLoading(false);
    }
  }, [familyId]);

  // ── Fetch subfamilies ───────────────────────────────
  const fetchSubfamilies = useCallback(
    async (page: number) => {
      if (!familyId) return;
      setSubfamiliesLoading(true);
      try {
        const response = await getFilteredSubfamilies({
          page,
          pageSize: subfamiliesPageSize,
          filters: { familyId },
        });
        const { items, total } = response.data;
        setSubfamilies(items.map(mapToSubfamilyModel));
        setSubfamiliesTotal(total);
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Erreur lors du chargement";
        toast.error("Erreur lors du chargement des sous-familles", {
          description: message,
        });
      } finally {
        setSubfamiliesLoading(false);
      }
    },
    [familyId],
  );

  // ── Handle delete ───────────────────────────────────
  const handleDelete = async () => {
    if (!family) return;
    setDeleteLoading(true);
    try {
      await deleteFamily(family.id);
      toast("Famille supprimée avec succès");
      navigate("/classement/families");
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Erreur lors de la suppression de la famille";
      toast.error(message);
    } finally {
      setDeleteLoading(false);
      setShowDeleteModal(false);
    }
  };

  // ── Load on mount ───────────────────────────────────
  useEffect(() => {
    fetchFamily();
  }, [fetchFamily]);

  // ── Load subfamilies when tab/page changes ──────────
  useEffect(() => {
    if (activeTab === "subfamilies") {
      fetchSubfamilies(subfamiliesPage);
    }
  }, [activeTab, subfamiliesPage, fetchSubfamilies]);

  const handleTabChange = (value: string) => {
    setActiveTab(value as TabValue);
    if (value === "subfamilies") setSubfamiliesPage(1);
    if (value === "edit" && family) {
      form.reset({ name: family.name });
      setUpdateError(null);
    }
  };

  const totalSubfamilyPages = Math.ceil(subfamiliesTotal / subfamiliesPageSize);

  // ── Loading state ───────────────────────────────────
  if (familyLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Chargement de la famille...
            </p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // ── Not found state ─────────────────────────────────
  if (familyNotFound) {
    return <NotFound />;
  }

  // ── Error state ─────────────────────────────────────
  if (familyError || !family) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <FolderTree className="h-12 w-12 text-muted-foreground/40" />
          <div className="text-center">
            <h2 className="text-xl font-semibold text-foreground mb-1">
              Famille introuvable
            </h2>
            <p className="text-sm text-muted-foreground mb-4">
              {familyError ?? "Cette famille n'existe pas ou a été supprimée."}
            </p>
            <Button
              variant="outline"
              onClick={() => navigate("/classement/families")}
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
          onClick={() => navigate("/classement/families")}
          className="gap-2 text-muted-foreground hover:text-foreground -ml-3"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux familles
        </Button>

        {canDeleteFamily && (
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
              {family.name}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {subfamiliesTotal} sous-famille
              {subfamiliesTotal !== 1 ? "s" : ""} associée
              {subfamiliesTotal !== 1 ? "s" : ""}
            </p>
          </div>
        </div>
      </div>

      {/* ── Tabs: Sous-familles / Modifier ────────────── */}
      <Tabs
        value={activeTab}
        onValueChange={handleTabChange}
        className="w-full"
      >
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="subfamilies" className="gap-2">
            <Layers className="h-4 w-4" />
            Sous-familles
          </TabsTrigger>
          <TabsTrigger value="edit" className="gap-2">
            <UserRoundPen className="h-4 w-4" />
            Modifier
          </TabsTrigger>
        </TabsList>

        {/* ════════════════════════════════════════════════
            TAB 1 — SOUS-FAMILLES
            ════════════════════════════════════════════════ */}
        <TabsContent value="subfamilies" className="mt-6 space-y-4">
          {subfamiliesLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : subfamilies.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Layers className="mx-auto h-8 w-8 mb-2 opacity-50" />
              <p>Aucune sous-famille associée à cette famille.</p>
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
                          <span>Famille</span>
                        </div>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {subfamilies.map((subfamily) => (
                      <TableRow
                        key={subfamily.id}
                        className="transition-colors hover:bg-muted/50"
                      >
                        <TableCell className="font-medium">
                          {subfamily.name}
                        </TableCell>
                        <TableCell>
                          <span className="text-muted-foreground">
                            {subfamily.familyName || family.name}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {totalSubfamilyPages > 1 && (
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        onClick={() =>
                          setSubfamiliesPage((p) => Math.max(1, p - 1))
                        }
                        className={cn(
                          subfamiliesPage === 1 &&
                            "pointer-events-none opacity-50",
                        )}
                      />
                    </PaginationItem>
                    {Array.from(
                      { length: totalSubfamilyPages },
                      (_, i) => i + 1,
                    ).map((page) => (
                      <PaginationItem key={page}>
                        <PaginationLink
                          onClick={() => setSubfamiliesPage(page)}
                          isActive={page === subfamiliesPage}
                        >
                          {page}
                        </PaginationLink>
                      </PaginationItem>
                    ))}
                    <PaginationItem>
                      <PaginationNext
                        onClick={() =>
                          setSubfamiliesPage((p) =>
                            Math.min(totalSubfamilyPages, p + 1),
                          )
                        }
                        className={cn(
                          subfamiliesPage === totalSubfamilyPages &&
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
            ════════════════════════════════════════════════ */}
        <TabsContent value="edit" className="mt-6 space-y-6">
          <div className="rounded-xl border border-border bg-card shadow-sm p-6">
            <h3 className="text-lg font-semibold text-foreground mb-6 flex items-center gap-2">
              <UserRoundPen className="h-5 w-5 text-primary" />
              Modifier le nom de la famille
            </h3>

            <Form {...form}>
              <form
                id="update-family-form"
                onSubmit={
                  canUpdateFamily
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
                  disabled={updateLoading || !canUpdateFamily}
                  className="space-y-6"
                >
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
                            placeholder="Nom de la famille"
                            disabled={updateLoading || !canUpdateFamily}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex items-center gap-3 pt-2">
                    <Button
                      type="submit"
                      disabled={updateLoading || !canUpdateFamily}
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
                        setActiveTab("subfamilies");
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
        title="Supprimer la famille"
        description={`Voulez-vous vraiment supprimer "${family.name}" ? Cette action est irréversible.`}
        onOpenChange={setShowDeleteModal}
        onConfirm={handleDelete}
        open={showDeleteModal}
      />
    </DashboardLayout>
  );
}
