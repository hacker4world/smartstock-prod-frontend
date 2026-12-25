import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { NotFound } from "@/pages/NotFound";
import { isNotFoundError, isValidId } from "@/lib/api-error";
import { Button } from "@/components/ui/button";
import { StatusBanner } from "@/components/reusables/status-banner";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { ReturnDetailsView } from "@/components/returns/ReturnDetailsView";
import { ReturnEntity } from "@/models/return.model";
import { findOneReturn, removeReturn } from "@/services/return.service";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

export function ConfirmedReturnDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [returnData, setReturnData] = useState<ReturnEntity | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  // Delete state
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    async function loadReturn() {
      const returnId = Number(id);
      if (!isValidId(returnId)) {
        setNotFound(true);
        setIsLoading(false);
        return;
      }
      try {
        setIsLoading(true);
        setNotFound(false);
        const response = await findOneReturn(returnId);
        setReturnData(response.data);
      } catch (err: unknown) {
        if (isNotFoundError(err)) {
          setNotFound(true);
          return;
        }
        const msg =
          err instanceof Error
            ? err.message
            : "Erreur lors du chargement du retour";
        setFetchError(msg);
      } finally {
        setIsLoading(false);
      }
    }
    loadReturn();
  }, [id]);

  const handleDelete = async () => {
    if (!returnData) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await removeReturn(returnData.id);
      toast.success("Retour supprimé avec succès");
      setShowDeleteModal(false);
      navigate("/article-returns/confirmed-returns");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erreur de suppression";
      setDeleteError(msg);
    } finally {
      setIsDeleting(false);
    }
  };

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

  if (!returnData || fetchError) {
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
          <Button
            onClick={() => navigate("/article-returns/confirmed-returns")}
          >
            Retourner à la liste
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <ReturnDetailsView
        returnData={returnData}
        breadcrumb="Retours / Retour confirmé"
        backLabel="Retour aux retours confirmés"
        onBack={() => navigate("/article-returns/confirmed-returns")}
        error={deleteError}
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
            Supprimer le retour
          </Button>
        }
      />

      <ConfirmDeleteModal
        title="Supprimer le retour"
        description={`Voulez-vous vraiment supprimer le retour confirmé #${returnData.id} ? Cette action est irréversible. Le stock sera ajusté en conséquence.`}
        onOpenChange={setShowDeleteModal}
        onConfirm={handleDelete}
        open={showDeleteModal}
      />
    </DashboardLayout>
  );
}
