import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { NotFound } from "@/pages/NotFound";
import { isNotFoundError, isValidId } from "@/lib/api-error";
import { Button } from "@/components/ui/button";
import { StatusBanner } from "@/components/reusables/status-banner";
import { ConfirmActionModal } from "@/components/reusables/ConfirmActionModal";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { RequestDetailsView } from "@/components/requests/RequestDetailsView";
import { Loader2, CheckCircle, Trash2 } from "lucide-react";
import { findRequestById } from "@/services/request.service";
import { ProductRequestEntity } from "@/models/request.model";
import { usePendingRequestDetails } from "@/hooks/pending-requests/usePendingRequestDetails";
import { PermissionName } from "@/models/permissions.enum";
import { useAuthStore } from "@/store/authStore";

export function PendingRequestDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canDelete = permissionSet.has(PermissionName.DELETE_PENDING_REQUEST);
  const canConfirm = permissionSet.has(PermissionName.CONFIRM_PENDING_REQUEST);

  // 1. State for data fetching
  const [requestData, setRequestData] = useState<ProductRequestEntity | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  // 2. Hook for handling actions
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
  } = usePendingRequestDetails(requestData, () =>
    navigate("/article-requests/pending-requests"),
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
        const response = await findRequestById(requestId);
        setRequestData(response.data);
      } catch (err: any) {
        if (isNotFoundError(err)) {
          setNotFound(true);
          return;
        }
        setFetchError(
          err.response?.data?.message ||
            "Erreur lors du chargement de la demande",
        );
      } finally {
        setIsLoading(false);
      }
    }
    loadRequest();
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
          <Button
            onClick={() => navigate("/article-requests/pending-requests")}
          >
            Retourner à la liste
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <RequestDetailsView
        requestData={requestData}
        mode="pending"
        breadcrumb="Demandes / Demande en attente"
        backLabel="Retour aux demandes en attente"
        onBack={() => navigate("/article-requests/pending-requests")}
        error={error}
        actions={
          canDelete || canConfirm ? (
            <>
              {canDelete && (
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
              {canConfirm && (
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
                  Confirmer la demande
                </Button>
              )}
            </>
          ) : undefined
        }
      />

      <ConfirmDeleteModal
        title="Supprimer la demande"
        description={`Voulez-vous vraiment supprimer la demande #${requestData.id} ? Cette action est irréversible.`}
        onOpenChange={setShowDeleteModal}
        onConfirm={handleConfirmDelete}
        open={showDeleteModal}
      />
      <ConfirmActionModal
        title="Confirmer la demande"
        description={`Voulez-vous vraiment confirmer la demande #${requestData.id} ? Cette action est irréversible.`}
        onOpenChange={setShowConfirmModal}
        onConfirm={handleConfirm}
        open={showConfirmModal}
      />
    </DashboardLayout>
  );
}
