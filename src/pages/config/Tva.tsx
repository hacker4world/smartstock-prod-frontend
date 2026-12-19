import { useEffect, useState } from "react";
import { toast } from "sonner";
import { isAxiosError } from "axios";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { CreateTvaModal } from "@/components/modals/tva/CreateTvaModal";
import { EditTvaModal } from "@/components/modals/tva/EditTvaModal";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { StatusBanner } from "@/components/reusables/status-banner";
import { Button } from "@/components/ui/button";
import { useTvaStore } from "@/store/tvaStore";
import { TvaModel } from "@/models/Tva.model";
import { deleteTva } from "@/services/tva.service";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";
import {
  Loader2,
  Pencil,
  Percent,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";

export function Tva() {
  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canCreateTva = permissionSet.has(PermissionName.CREATE_TVA);
  const canUpdateTva = permissionSet.has(PermissionName.UPDATE_TVA);
  const canDeleteTva = permissionSet.has(PermissionName.DELETE_TVA);

  const {
    tvas,
    isLoading,
    error,
    fetchTvas,
    refreshTvas,
    removeTva,
    reset,
    clearError,
  } = useTvaStore();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editTva, setEditTva] = useState<TvaModel | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TvaModel | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    fetchTvas();
    return () => {
      reset();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleConfirmDelete = async (): Promise<boolean> => {
    if (!deleteTarget) return true;
    setDeleteError(null);
    try {
      await deleteTva(deleteTarget.id);
      removeTva(deleteTarget.id);
      toast.success("TVA supprimée avec succès");
      setDeleteTarget(null);
      return true;
    } catch (err: unknown) {
      const message = isAxiosError(err)
        ? (err.response?.data as { message?: string })?.message ||
          "Erreur lors de la suppression de la TVA"
        : "Erreur lors de la suppression de la TVA";
      setDeleteError(message);
      toast.error(message);
      return false;
    }
  };

  return (
    <DashboardLayout>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Management des TVA
          </h1>
          <p className="text-muted-foreground mt-1">
            Gérez les taux de TVA enregistrés
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={refreshTvas}
            variant="outline"
            disabled={isLoading}
            className="gap-2 border-border h-10 shadow-sm"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            Actualiser
          </Button>
          {canCreateTva && (
            <Button
              onClick={() => setShowCreateModal(true)}
              className="gap-2 h-10 shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Ajouter une TVA
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-6">
          <StatusBanner
            variant="danger"
            title="Erreur"
            description={error}
            className="mb-4 relative"
          />
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <table className="w-full caption-bottom text-sm">
          <thead className="[&_tr]:border-b">
            <tr className="border-b border-border/50 bg-muted/30 transition-colors hover:bg-muted/40">
              <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Percent className="h-4 w-4 text-primary" />
                  <span className="uppercase text-xs tracking-wider">ID</span>
                </div>
              </th>
              <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Percent className="h-4 w-4 text-primary" />
                  <span className="uppercase text-xs tracking-wider">
                    Taux (%)
                  </span>
                </div>
              </th>
              <th className="h-12 px-6 text-right align-middle font-medium text-muted-foreground">
                <span className="uppercase text-xs tracking-wider">
                  Actions
                </span>
              </th>
            </tr>
          </thead>
          <tbody className="[&_tr:last-child]:border-0">
            {isLoading && tvas.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      Chargement des TVA...
                    </p>
                  </div>
                </td>
              </tr>
            ) : tvas.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <Percent className="h-8 w-8 text-muted-foreground/40" />
                    <p className="text-sm text-muted-foreground">
                      Aucune TVA trouvée
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              tvas.map((tva) => (
                <tr
                  key={tva.id}
                  className="border-b border-border/50 transition-colors hover:bg-muted/50"
                >
                  <td className="px-6 py-4 align-middle font-medium text-muted-foreground">
                    #{tva.id}
                  </td>
                  <td className="px-6 py-4 align-middle">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold text-sm ring-1 ring-primary/20">
                        <Percent className="h-4 w-4" />
                      </div>
                      <span className="font-medium text-foreground">
                        {Number(tva.amount).toLocaleString("fr-FR", {
                          maximumFractionDigits: 2,
                        })}{" "}
                        %
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right align-middle">
                    <div className="flex items-center justify-end gap-2">
                      {canUpdateTva && (
                        <Button
                          onClick={() => setEditTva(tva)}
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10"
                        >
                          <span className="sr-only">Modifier</span>
                          <Pencil className="h-4 w-4" />
                        </Button>
                      )}
                      {canDeleteTva && (
                        <Button
                          onClick={() => {
                            setDeleteError(null);
                            setDeleteTarget(tva);
                          }}
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        >
                          <span className="sr-only">Supprimer</span>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <CreateTvaModal
        open={showCreateModal}
        onOpenChange={setShowCreateModal}
      />

      <EditTvaModal
        open={editTva !== null}
        onOpenChange={(open) => {
          if (!open) setEditTva(null);
        }}
        tva={editTva}
      />

      <ConfirmDeleteModal
        title="Supprimer la TVA"
        description="Voulez-vous vraiment supprimer cette TVA ? Cette action est irréversible."
        error={deleteError}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        onConfirm={handleConfirmDelete}
        open={deleteTarget !== null}
      />
    </DashboardLayout>
  );
}
