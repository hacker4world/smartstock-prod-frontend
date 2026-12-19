import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusBanner } from "@/components/reusables/status-banner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TurnIntoExportModal } from "@/components/modals/requests/TurnIntoExport";
import {
  Loader2,
  Package,
  FileText,
  Info,
  Calendar,
  User,
  MessageSquare,
  HardHat,
  ArrowLeft,
  Truck,
  ExternalLink,
  Boxes,
} from "lucide-react";
import { findRequestById } from "@/services/request.service";
import { ProductRequestEntity } from "@/models/request.model";
import { useConfirmedRequestDetails } from "@/hooks/confirmed-requests/useConfirmedRequestDetails";
import { base_url } from "@/services/axios.client";

export function ConfirmedRequestDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // 1. State for data fetching
  const [requestData, setRequestData] = useState<ProductRequestEntity | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<
    "basic" | "products" | "documents"
  >("basic");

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
      try {
        setIsLoading(true);
        const response = await findRequestById(Number(id));
        setRequestData(response.data);
      } catch (err: any) {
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

  // Build document URL for confirmed requests
  const ficheExpedition = requestData?.ficheExpedition;
  const docUrl =
    requestData?.confirmed && ficheExpedition
      ? `${base_url}/uploads/demandes/${requestData.id}/${ficheExpedition}`
      : null;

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
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/article-requests/confirmed-requests")}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" /> Retour
          </Button>
          <h1 className="text-2xl font-bold tracking-tight">
            Détails de la demande — #{requestData.id}
          </h1>
        </div>

        <Button
          onClick={openConvertModal}
          disabled={isConverting}
          className="gap-2"
        >
          {isConverting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Truck className="h-4 w-4" />
          )}
          Convertir en exportation
        </Button>
      </div>

      {convertError && (
        <StatusBanner
          variant="danger"
          title="Erreur"
          description={convertError}
          className="mb-6"
        />
      )}

      <Tabs
        value={activeTab}
        onValueChange={(v) =>
          setActiveTab(v as "basic" | "products" | "documents")
        }
        className="mx-auto w-full max-w-5xl"
      >
        <TabsList className="grid w-full max-w-lg grid-cols-3">
          <TabsTrigger value="basic" className="gap-2">
            <Info className="h-4 w-4" /> Informations
          </TabsTrigger>
          <TabsTrigger value="products" className="gap-2">
            <Boxes className="h-4 w-4" /> Produits
          </TabsTrigger>
          <TabsTrigger value="documents" className="gap-2">
            <FileText className="h-4 w-4" /> Documents
          </TabsTrigger>
        </TabsList>

        {/* General Information */}
        <TabsContent value="basic" className="mt-6">
          <div className="grid grid-cols-1 gap-x-4 gap-y-5 rounded-xl border border-border bg-card p-6 shadow-sm sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2 text-muted-foreground">
                <Calendar className="h-4 w-4" /> Date
              </label>
              <Input
                type="date"
                value={requestData.date}
                readOnly
                disabled
                className="bg-muted/50"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2 text-muted-foreground">
                <HardHat className="h-4 w-4" /> Chantier
              </label>
              <Input
                value={
                  requestData.constructionSite?.name ??
                  requestData.constructionSiteName ??
                  "—"
                }
                readOnly
                disabled
                className="bg-muted/50"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2 text-muted-foreground">
                <User className="h-4 w-4" /> Demandeur
              </label>
              <Input
                value={
                  requestData.account
                    ? `${requestData.account.firstname} ${requestData.account.lastname}`
                    : "—"
                }
                readOnly
                disabled
                className="bg-muted/50"
              />
            </div>
            <div className="space-y-2 sm:col-span-2 lg:col-span-3">
              <label className="text-sm font-medium flex items-center gap-2 text-muted-foreground">
                <MessageSquare className="h-4 w-4" /> Observation
              </label>
              <Input
                value={requestData.observation || "—"}
                readOnly
                disabled
                className="bg-muted/50"
              />
            </div>
          </div>
        </TabsContent>

        {/* Products */}
        <TabsContent value="products" className="mt-6">
          <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
            <div className="p-4 border-b border-border bg-muted/30 flex items-center gap-2 font-semibold">
              <Package className="h-4 w-4 text-primary" />
              Produits demandés
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produit</TableHead>
                  <TableHead className="text-right">Quantité demandée</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {!requestData.requestItems ||
                requestData.requestItems.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={2}
                      className="text-center py-8 text-muted-foreground"
                    >
                      Aucun produit associé
                    </TableCell>
                  </TableRow>
                ) : (
                  requestData.requestItems.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">
                        {item.product?.name ?? "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        {Math.trunc(Number(item.requestedStock))}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* Documents */}
        <TabsContent value="documents" className="mt-6">
          <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
            <div className="p-4 border-b border-border bg-muted/30 flex items-center gap-2 font-semibold">
              <FileText className="h-4 w-4 text-primary" />
              Documents
            </div>
            <div className="p-6">
              {docUrl ? (
                <div className="rounded-lg border p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <FileText className="h-5 w-5 text-blue-600" />
                    <div>
                      <p className="text-sm font-medium">
                        Fiche d&apos;expédition
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {ficheExpedition}
                      </p>
                    </div>
                  </div>
                  <a
                    href={docUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-800 underline"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Ouvrir le PDF
                  </a>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Aucun document disponible pour le moment.
                </p>
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>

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
