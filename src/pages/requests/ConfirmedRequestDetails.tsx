import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { NotFound } from "@/pages/NotFound";
import { isNotFoundError, isValidId } from "@/lib/api-error";
import { Button } from "@/components/ui/button";
import { StatusBanner } from "@/components/reusables/status-banner";
import { RequestDetailsView } from "@/components/requests/RequestDetailsView";
import { TurnIntoExportModal } from "@/components/modals/requests/TurnIntoExport";
import { Loader2, Truck } from "lucide-react";
import { findRequestById } from "@/services/request.service";
import { ProductRequestEntity } from "@/models/request.model";
import { useConfirmedRequestDetails } from "@/hooks/confirmed-requests/useConfirmedRequestDetails";
import { PermissionName } from "@/models/permissions.enum";
import { useAuthStore } from "@/store/authStore";

export function ConfirmedRequestDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canConvert = permissionSet.has(
    PermissionName.CONVERT_CONFIRMED_REQUEST,
  );

  // 1. State for data fetching
  const [requestData, setRequestData] = useState<ProductRequestEntity | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  // 2. Hook for handling actions
  const {
    isConverting,
    convertError,
    showConvertModal,
    setShowConvertModal,
    openConvertModal,
    closeConvertModal,
    handleConvertSubmit,
  } = useConfirmedRequestDetails(requestData);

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

  // 3. Handle Loading/Error states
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
            onClick={() => navigate("/article-requests/confirmed-requests")}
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
        mode="confirmed"
        breadcrumb="Demandes / Demande confirmée"
        backLabel="Retour aux demandes confirmées"
        onBack={() => navigate("/article-requests/confirmed-requests")}
        error={convertError}
        actions={
          canConvert ? (
            <Button
              onClick={openConvertModal}
              disabled={isConverting}
              className="h-10 gap-2 shadow-sm"
            >
              {isConverting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Truck className="h-4 w-4" />
              )}
              Convertir en exportation
            </Button>
          ) : undefined
        }
      />

      {/* Convert to Export Modal */}
      {showConvertModal && (
        <TurnIntoExportModal
          open={showConvertModal}
          onOpenChange={(open) => {
            if (!open) closeConvertModal();
          }}
          request={requestData}
          isSubmitting={isConverting}
          error={convertError}
          onSubmit={handleConvertSubmit}
        />
      )}
    </DashboardLayout>
  );
}
