import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { NotFound } from "@/pages/NotFound";
import { isNotFoundError, isValidId } from "@/lib/api-error";
import { Button } from "@/components/ui/button";
import { StatusBanner } from "@/components/reusables/status-banner";
import { PurchaseRequestDetailsView } from "@/components/purchase-requests/PurchaseRequestDetailsView";
import { Loader2, ExternalLink } from "lucide-react";
import { findPurchaseRequestById } from "@/services/purchaseRequest.service";
import { base_url } from "@/services/axios.client";
import { PurchaseRequestEntity } from "@/models/purchaseRequest.model";

export function ConfirmedPurchaseRequestDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [requestData, setRequestData] = useState<PurchaseRequestEntity | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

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
          <Button onClick={() => navigate("/purchase-requests/confirmed")}>
            Retourner à la liste
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  const documentUrl =
    requestData.confirmed && requestData.demandeAchat
      ? `${base_url}/uploads/achats/${requestData.id}/${requestData.demandeAchat}`
      : null;

  return (
    <DashboardLayout>
      <PurchaseRequestDetailsView
        requestData={requestData}
        mode="confirmed"
        breadcrumb="Demandes d’achat / Demande confirmée"
        backLabel="Retour aux demandes d’achat confirmées"
        onBack={() => navigate("/purchase-requests/confirmed")}
        actions={
          documentUrl ? (
            <a
              href={documentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
            >
              <ExternalLink className="h-4 w-4" />
              Ouvrir la demande d’achat
            </a>
          ) : undefined
        }
      />
    </DashboardLayout>
  );
}
