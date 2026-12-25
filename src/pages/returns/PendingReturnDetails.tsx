import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { NotFound } from "@/pages/NotFound";
import { isNotFoundError, isValidId } from "@/lib/api-error";
import { Button } from "@/components/ui/button";
import { StatusBanner } from "@/components/reusables/status-banner";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { ConfirmReturnModal } from "@/components/modals/returns/ConfirmReturnModal";
import { TransporterInfoModal } from "@/components/modals/returns/TransporterInfoModal";
import { ReturnDetailsView } from "@/components/returns/ReturnDetailsView";
import { ReturnEntity } from "@/models/return.model";
import {
  findOneReturn,
  removeReturn,
  confirmReturn,
} from "@/services/return.service";
import { usePendingReturnStore } from "@/store/pendingReturnsStore";
import { Loader2, Trash2, CheckCircle } from "lucide-react";
import { toast } from "sonner";

export function PendingReturnDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // Data fetching state
  const [returnData, setReturnData] = useState<ReturnEntity | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  // UI state
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showTransporterModal, setShowTransporterModal] = useState(false);
  const [restockItems, setRestockItems] = useState<
    { productId: number; restock: boolean }[] | null
  >(null);
  const [error, setError] = useState<string | null>(null);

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
    setError(null);
    try {
      await removeReturn(returnData.id);
      usePendingReturnStore.getState().removeReturn(returnData.id);
      toast.success("Retour supprimé avec succès");
      setShowDeleteModal(false);
      navigate("/article-returns/pending-returns");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erreur de suppression";
      setError(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleProceedRestock = (
    items: { productId: number; restock: boolean }[],
  ) => {
    setRestockItems(items);
    setShowConfirmModal(false);
    setShowTransporterModal(true);
  };

  const handleConfirmWithTransporter = async (transporterInfo: {
    transporterName: string;
    transporterMatricule: string;
  }) => {
    if (!returnData || !restockItems) return;
    setIsConfirming(true);
    setError(null);
    try {
      await confirmReturn(returnData.id, {
        items: restockItems,
        ...transporterInfo,
      });
      usePendingReturnStore.getState().removeReturn(returnData.id);
      toast.success("Retour confirmé avec succès");
      setShowTransporterModal(false);
      navigate("/article-returns/pending-returns");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erreur de confirmation";
      setError(msg);
    } finally {
      setIsConfirming(false);
    }
  };

  const isOperating = isDeleting || isConfirming;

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
          <Button onClick={() => navigate("/article-returns/pending-returns")}>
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
        breadcrumb="Retours / Retour en attente"
        backLabel="Retour aux retours en attente"
        onBack={() => navigate("/article-returns/pending-returns")}
        error={error}
        actions={
          <>
            <Button
              variant="destructive"
              onClick={() => setShowDeleteModal(true)}
              disabled={isOperating}
              className="h-10 gap-2 shadow-sm"
            >
              {isDeleting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              Supprimer le retour
            </Button>
            <Button
              onClick={() => setShowConfirmModal(true)}
              disabled={isOperating}
              className="h-10 gap-2 shadow-sm"
            >
              {isConfirming ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle className="h-4 w-4" />
              )}
              Confirmer le retour
            </Button>
          </>
        }
      />

      <ConfirmDeleteModal
        title="Supprimer le retour"
        description={`Voulez-vous vraiment supprimer le retour #${returnData.id} ? Cette action est irréversible.`}
        onOpenChange={setShowDeleteModal}
        onConfirm={handleDelete}
        open={showDeleteModal}
      />

      <ConfirmReturnModal
        open={showConfirmModal}
        onOpenChange={setShowConfirmModal}
        returnData={returnData}
        isSubmitting={false}
        error={null}
        onProceed={handleProceedRestock}
      />

      <TransporterInfoModal
        open={showTransporterModal}
        onOpenChange={setShowTransporterModal}
        isSubmitting={isConfirming}
        error={error}
        onSubmit={handleConfirmWithTransporter}
      />
    </DashboardLayout>
  );
}
