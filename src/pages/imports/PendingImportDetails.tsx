import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { NotFound } from "@/pages/NotFound";
import { isNotFoundError, isValidId } from "@/lib/api-error";
import { Button } from "@/components/ui/button";
import { StatusBanner } from "@/components/reusables/status-banner";
import { ConfirmActionModal } from "@/components/reusables/ConfirmActionModal";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { ImportDetailsView } from "@/components/imports/ImportDetailsView";
import { Loader2, CheckCircle, Trash2 } from "lucide-react";
import { findImportById } from "@/services/import-export.service";
import { ImportResponse } from "@/models/import-export.dtos";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";
import { useImportDetails } from "@/hooks/pending-imports/useImportDetails";

export function PendingImportDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const permissions = useAuthStore((state) => state.permissions);
  const canConfirmImport = permissions?.some(
    (p) => p.name === PermissionName.CONFIRM_IMPORT,
  );
  const canDeleteImport = permissions?.some(
    (p) => p.name === PermissionName.DENY_IMPORT,
  );

  // 1. State for data fetching
  const [importData, setImportData] = useState<ImportResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  // 2. ALL hooks must be called unconditionally at the top level
  // We pass importData (which might be null) to the hook.
  // The hook should handle null data internally or we provide a fallback.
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
    handleConfirmDelete,
    handleOpenDeleteModal,
  } = useImportDetails(importData, () => navigate("/imports/pending"));

  useEffect(() => {
    async function loadImport() {
      const importId = Number(id);
      if (!isValidId(importId)) {
        setNotFound(true);
        setIsLoading(false);
        return;
      }
      try {
        setIsLoading(true);
        setNotFound(false);
        const response = await findImportById(importId);
        setImportData(response.data);
      } catch (err: any) {
        if (isNotFoundError(err)) {
          setNotFound(true);
          return;
        }
        setFetchError(
          err.response?.data?.message ||
            "Erreur lors du chargement de l'entrée",
        );
      } finally {
        setIsLoading(false);
      }
    }
    loadImport();
  }, [id]);

  // 3. Handle Loading/Error states inside the JSX return, NOT via early return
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

  if (!importData || fetchError) {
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
          <Button onClick={() => navigate("/imports/pending")}>
            Retourner à la liste
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <ImportDetailsView
        importData={importData}
        breadcrumb="Entrées / Entrée en attente"
        backLabel="Retour aux entrées en attente"
        onBack={() => navigate("/imports/pending")}
        error={error}
        actions={
          <>
            {canDeleteImport && (
              <Button
                variant="destructive"
                onClick={handleOpenDeleteModal}
                disabled={isDeleting || isConfirming}
                className="h-10 gap-2 shadow-sm"
              >
                {isDeleting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
                Supprimer
              </Button>
            )}
            {canConfirmImport && (
              <Button
                onClick={handleOpenConfirmModal}
                disabled={isConfirming || isDeleting}
                className="h-10 gap-2 shadow-sm"
              >
                {isConfirming ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle className="h-4 w-4" />
                )}
                Confirmer l'entrée
              </Button>
            )}
          </>
        }
      />

      <ConfirmDeleteModal
        title="Supprimer l'entrée"
        description={`Voulez-vous vraiment supprimer l'entrée #${importData.id} ? Cette action est irréversible.`}
        onOpenChange={setShowDeleteModal}
        onConfirm={handleConfirmDelete}
        open={showDeleteModal}
      />
      <ConfirmActionModal
        title="Confirmer l'entrée"
        description={`Voulez-vous vraiment confirmer l'entrée #${importData.id} ? Cette action est irréversible.`}
        onOpenChange={setShowConfirmModal}
        onConfirm={handleConfirm}
        open={showConfirmModal}
      />
    </DashboardLayout>
  );
}
