import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { NotFound } from "@/pages/NotFound";
import { isNotFoundError, isValidId } from "@/lib/api-error";
import { Button } from "@/components/ui/button";
import { StatusBanner } from "@/components/reusables/status-banner";
import { ConfirmActionModal } from "@/components/reusables/ConfirmActionModal";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { ExportDetailsView } from "@/components/exports/ExportDetailsView";
import { Loader2, CheckCircle, Trash2 } from "lucide-react";
import { findOneExport } from "@/services/export.service";
import { ExportEntity } from "@/models/export.model";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";
import { useExportDetails } from "@/hooks/pending-exports/useExportDetails";

export function PendingExportDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const permissions = useAuthStore((state) => state.permissions);
  const canConfirmExport = permissions?.some(
    (p) => p.name === PermissionName.CONFIRM_EXPORT,
  );
  const canDeleteExport = permissions?.some(
    (p) => p.name === PermissionName.DENY_EXPORT,
  );

  // 1. State for data fetching
  const [exportData, setExportData] = useState<ExportEntity | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  // 2. ALL hooks must be called unconditionally at the top level
  const {
    isConfirming,
    isDeleting,
    error,
    showConfirmModal,
    setShowConfirmModal,
    showDeleteModal,
    setShowDeleteModal,
    handleConfirm,
    handleOpenConfirmModal,
    handleOpenDeleteModal,
    handleConfirmDelete,
  } = useExportDetails(exportData, () => navigate("/exports/pending"));

  useEffect(() => {
    async function loadExport() {
      const exportId = Number(id);
      if (!isValidId(exportId)) {
        setNotFound(true);
        setIsLoading(false);
        return;
      }
      try {
        setIsLoading(true);
        setNotFound(false);
        const response = await findOneExport(exportId);
        setExportData(response.data);
      } catch (err: any) {
        if (isNotFoundError(err)) {
          setNotFound(true);
          return;
        }
        setFetchError(
          err.response?.data?.message ||
            "Erreur lors du chargement de la sortie",
        );
      } finally {
        setIsLoading(false);
      }
    }
    loadExport();
  }, [id]);

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
          <p className="text-muted-foreground">Chargement des détails...</p>
        </div>
      </DashboardLayout>
    );
  }

  if (notFound) {
    return <NotFound />;
  }

  if (!exportData || fetchError) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
          {fetchError && (
            <StatusBanner
              variant="danger"
              title="Erreur"
              description={fetchError}
            />
          )}
          <Button onClick={() => navigate("/exports/pending")}>
            Retourner à la liste
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  const isOperating = isConfirming || isDeleting;

  return (
    <DashboardLayout>
      <ExportDetailsView
        exportData={exportData}
        breadcrumb="Sorties / Sortie en attente"
        backLabel="Retour aux sorties en attente"
        onBack={() => navigate("/exports/pending")}
        error={error}
        actions={
          <>
            {canDeleteExport && (
              <Button
                variant="destructive"
                onClick={handleOpenDeleteModal}
                disabled={isOperating}
                className="h-10 gap-2 shadow-sm"
              >
                {isDeleting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
                Supprimer la sortie
              </Button>
            )}
            {canConfirmExport && (
              <Button
                onClick={handleOpenConfirmModal}
                disabled={isOperating}
                className="h-10 gap-2 shadow-sm"
              >
                {isConfirming ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle className="h-4 w-4" />
                )}
                Confirmer la sortie
              </Button>
            )}
          </>
        }
      />

      <ConfirmDeleteModal
        title="Supprimer la sortie"
        description={`Voulez-vous vraiment supprimer la sortie #${exportData.id} ? Cette action est irréversible.`}
        onOpenChange={setShowDeleteModal}
        onConfirm={handleConfirmDelete}
        open={showDeleteModal}
      />
      <ConfirmActionModal
        title="Confirmer la sortie"
        description={`Voulez-vous vraiment confirmer la sortie #${exportData.id} ? Cette action est irréversible.`}
        onOpenChange={setShowConfirmModal}
        onConfirm={handleConfirm}
        open={showConfirmModal}
      />
    </DashboardLayout>
  );
}
