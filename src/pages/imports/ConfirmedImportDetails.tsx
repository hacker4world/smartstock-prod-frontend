import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { NotFound } from "@/pages/NotFound";
import { isNotFoundError, isValidId } from "@/lib/api-error";
import { Button } from "@/components/ui/button";
import { StatusBanner } from "@/components/reusables/status-banner";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { ImportDetailsView } from "@/components/imports/ImportDetailsView";
import { Loader2, Trash2 } from "lucide-react";
import { findImportById } from "@/services/import-export.service";
import { ImportResponse } from "@/models/import-export.dtos";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";
import { useConfirmedImportDetails } from "@/hooks/confirmed-imports/useConfirmedImportDetails";

export function ConfirmedImportDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const permissions = useAuthStore((state) => state.permissions);
  const canDeleteImport = permissions?.some(
    (p) => p.name === PermissionName.DENY_IMPORT,
  );

  // 1. State for data fetching
  const [importData, setImportData] = useState<ImportResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  // 2. ALL hooks must be called unconditionally at the top level
  const {
    isDeleting,
    error,
    showDeleteModal,
    setShowDeleteModal,
    handleOpenDeleteModal,
    handleConfirmDelete,
  } = useConfirmedImportDetails(Number(id), () =>
    navigate("/imports/confirmed"),
  );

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
          <Button onClick={() => navigate("/imports/confirmed")}>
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
        breadcrumb="Entrées / Entrée confirmée"
        backLabel="Retour aux entrées confirmées"
        onBack={() => navigate("/imports/confirmed")}
        error={error}
        actions={
          canDeleteImport ? (
            <Button
              variant="destructive"
              onClick={handleOpenDeleteModal}
              disabled={isDeleting}
              className="h-10 gap-2 shadow-sm"
            >
              {isDeleting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              Supprimer
            </Button>
          ) : null
        }
      />

      <ConfirmDeleteModal
        title="Supprimer l'entrée"
        description={`Voulez-vous vraiment supprimer l'entrée #${importData.id} ? Cette action est irréversible.`}
        onOpenChange={setShowDeleteModal}
        onConfirm={handleConfirmDelete}
        open={showDeleteModal}
      />
    </DashboardLayout>
  );
}
