import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { NotFound } from "@/pages/NotFound";
import { isNotFoundError, isValidId } from "@/lib/api-error";
import { Button } from "@/components/ui/button";
import { StatusBanner } from "@/components/reusables/status-banner";
import { ConfirmActionModal } from "@/components/reusables/ConfirmActionModal";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { PurchaseRequestDetailsView } from "@/components/purchase-requests/PurchaseRequestDetailsView";
import { Loader2, CheckCircle, Trash2 } from "lucide-react";
import { findPurchaseRequestById } from "@/services/purchaseRequest.service";
import { PurchaseRequestEntity } from "@/models/purchaseRequest.model";
import { usePurchaseRequestDetails } from "@/hooks/purchase-requests/usePurchaseRequestDetails";
import { PermissionName } from "@/models/permissions.enum";
import { useAuthStore } from "@/store/authStore";

export function PendingPurchaseRequestDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canDelete = permissionSet.has(
    PermissionName.DELETE_PENDING_PURCHASE_REQUEST,
  );
  const canConfirm = permissionSet.has(
    PermissionName.CONFIRM_PENDING_PURCHASE_REQUEST,
  );

  const [requestData, setRequestData] = useState<PurchaseRequestEntity | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const {
    isConfirming,
    isDenying,
    error,
    showConfirmModal,
    setShowConfirmModal,
    showDenyModal,
    setShowDenyModal,
    handleOpenConfirmModal,
    handleOpenDenyModal,
    handleConfirm,
    handleDeny,
  } = usePurchaseRequestDetails("pending", requestData, () =>
    navigate("/purchase-requests/pending"),
  );

  useEffect(() => {
    async function loadRequest() {
      const requestId = Number(id);
      if (!isValidId(requestId)) {
        setNotFound(true);
        setIsLoading(false);
        return;
      }
      try {
        setIsLoading(true);
        setNotFound(false);
        const response = await findPurchaseRequestById(requestId);
        setRequestData(response.data);
      } catch (err: any) {
        if (isNotFoundError(err)) {
          setNotFound(true);
          return;
        }
        setFetchError(
          err.response?.data?.message ||
            "Erreur lors du chargement de la demande d’achat",
        );
      } finally {
        setIsLoading(false);
      }
    }
    loadRequest();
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

  if (!requestData || fetchError) {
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
          <Button onClick={() => navigate("/purchase-requests/pending")}>
            Retourner à la liste
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <PurchaseRequestDetailsView
        requestData={requestData}
        mode="pending"
        breadcrumb="Demandes d’achat / Demande en attente"
        backLabel="Retour aux demandes d’achat en attente"
        onBack={() => navigate("/purchase-requests/pending")}
        error={error}
        actions={
          canDelete || canConfirm ? (
            <>
              {canDelete && (
                <Button
                  variant="destructive"
                  onClick={handleOpenDenyModal}
                  disabled={isDenying || isConfirming}
                  className="h-10 gap-2 shadow-sm"
                >
                  {isDenying ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                  Supprimer
                </Button>
              )}
              {canConfirm && (
                <Button
                  onClick={handleOpenConfirmModal}
                  disabled={isConfirming || isDenying}
                  className="h-10 gap-2 shadow-sm"
                >
                  {isConfirming ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle className="h-4 w-4" />
                  )}
                  Confirmer la demande
                </Button>
              )}
            </>
          ) : undefined
        }
      />

      <ConfirmDeleteModal
        title="Supprimer la demande d’achat"
        description={`Voulez-vous vraiment supprimer la demande d’achat #${requestData.id} ? Cette action est irréversible.`}
        error={error}
        onOpenChange={setShowDenyModal}
        onConfirm={handleDeny}
        open={showDenyModal}
      />
      <ConfirmActionModal
        title="Confirmer la demande d’achat"
        description={`Voulez-vous vraiment confirmer la demande d’achat #${requestData.id} ? Cette action est irréversible.`}
        error={error}
        onOpenChange={setShowConfirmModal}
        onConfirm={handleConfirm}
        open={showConfirmModal}
      />
    </DashboardLayout>
  );
}
