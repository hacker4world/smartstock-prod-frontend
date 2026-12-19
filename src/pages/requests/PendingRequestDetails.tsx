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
import { ConfirmActionModal } from "@/components/reusables/ConfirmActionModal";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import {
  Loader2,
  CheckCircle,
  Trash2,
  Package,
  Info,
  Calendar,
  User,
  MessageSquare,
  HardHat,
  ArrowLeft,
  Boxes,
} from "lucide-react";
import { findRequestById } from "@/services/request.service";
import { ProductRequestEntity } from "@/models/request.model";
import { usePendingRequestDetails } from "@/hooks/pending-requests/usePendingRequestDetails";

export function PendingRequestDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // 1. State for data fetching
  const [requestData, setRequestData] = useState<ProductRequestEntity | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"basic" | "products">("basic");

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
    handleDelete,
    handleOpenDeleteModal,
    handleConfirmDelete,
  } = usePendingRequestDetails(requestData, () =>
    navigate("/article-requests/pending-requests"),
  );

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
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/article-requests/pending-requests")}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" /> Retour
          </Button>
          <h1 className="text-2xl font-bold tracking-tight">
            Détails de la demande — #{requestData.id}
          </h1>
        </div>

        <div className="flex gap-2">
          <Button
            variant="destructive"
            onClick={handleOpenDeleteModal}
            disabled={isDeleting || isConfirming}
            className="gap-2"
          >
            {isDeleting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
            Supprimer
          </Button>
          <Button
            onClick={handleOpenConfirmModal}
            disabled={isConfirming || isDeleting}
            className="gap-2"
          >
            {isConfirming ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle className="h-4 w-4" />
            )}
            Confirmer la demande
          </Button>
        </div>
      </div>

      {error && (
        <StatusBanner
          variant="danger"
          title="Erreur"
          description={error}
          className="mb-6"
        />
      )}

      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as "basic" | "products")}
        className="mx-auto w-full max-w-5xl"
      >
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="basic" className="gap-2">
            <Info className="h-4 w-4" /> Informations
          </TabsTrigger>
          <TabsTrigger value="products" className="gap-2">
            <Boxes className="h-4 w-4" /> Produits
          </TabsTrigger>
        </TabsList>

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

        <TabsContent value="products" className="mt-6">
          <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
            <div className="p-4 border-b border-border bg-muted/30 flex items-center gap-2 font-semibold">
              <Package className="h-4 w-4 text-primary" /> Produits demandés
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
      </Tabs>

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
