import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { NotFound } from "@/pages/NotFound";
import { isNotFoundError, isValidId } from "@/lib/api-error";
import { Button } from "@/components/ui/button";
import { StatusBanner } from "@/components/reusables/status-banner";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { ExportDetailsView } from "@/components/exports/ExportDetailsView";
import { Loader2, Trash2 } from "lucide-react";
import { findOneExport, removeExport } from "@/services/export.service";
import { ExportEntity } from "@/models/export.model";

export function ConfirmedExportDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // 1. State for data fetching
  const [exportData, setExportData] = useState<ExportEntity | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  // 2. Hooks
  const {
    isDeleting,
    error,
    showDeleteModal,
    setShowDeleteModal,
    handleConfirmDelete,
  } = useConfirmedExportDetails(exportData, () =>
    navigate("/exports/confirmed"),
  );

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
          <Button onClick={() => navigate("/exports/confirmed")}>
            Retourner à la liste
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <ExportDetailsView
        exportData={exportData}
        breadcrumb="Sorties / Sortie confirmée"
        backLabel="Retour aux sorties confirmées"
        onBack={() => navigate("/exports/confirmed")}
        error={error}
        actions={
          <Button
            variant="destructive"
            onClick={() => setShowDeleteModal(true)}
            disabled={isDeleting}
            className="h-10 gap-2 shadow-sm"
          >
            {isDeleting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
            Supprimer la sortie
          </Button>
        }
      />

      <ConfirmDeleteModal
        title="Supprimer la sortie"
        description={`Voulez-vous vraiment supprimer la sortie confirmée #${exportData.id} ? Cette action est irréversible.`}
        onOpenChange={setShowDeleteModal}
        onConfirm={handleConfirmDelete}
        open={showDeleteModal}
      />
    </DashboardLayout>
  );
}

// Hook for delete functionality
function useConfirmedExportDetails(
  exportData: ExportEntity | null,
  onSuccess: () => void,
) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const handleConfirmDelete = async () => {
    if (!exportData) return;

    try {
      setIsDeleting(true);
      setError(null);
      await removeExport(exportData.id);
      onSuccess();
    } catch (err: any) {
      console.log(err);

      setError(err.response?.data?.message || "Erreur lors de la suppression");
    } finally {
      setIsDeleting(false);
    }
  };

  return {
    isDeleting,
    error,
    showDeleteModal,
    setShowDeleteModal,
    handleConfirmDelete,
  };
}
