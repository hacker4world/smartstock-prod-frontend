import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusBanner } from "@/components/reusables/status-banner";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import { ConfirmReturnModal } from "@/components/modals/returns/ConfirmReturnModal";
import { TransporterInfoModal } from "@/components/modals/returns/TransporterInfoModal";
import { ReturnEntity } from "@/models/return.model";
import {
  findOneReturn,
  removeReturn,
  confirmReturn,
} from "@/services/return.service";
import { usePendingReturnStore } from "@/store/pendingReturnsStore";
import {
  Loader2,
  Trash2,
  CheckCircle,
  Package,
  FileText,
  Info,
  Calendar,
  User,
  MessageSquare,
  HardHat,
  ArrowLeft,
} from "lucide-react";
import { toast } from "sonner";

export function PendingReturnDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // Data fetching state
  const [returnData, setReturnData] = useState<ReturnEntity | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // UI state
  const [activeTab, setActiveTab] = useState("basic");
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
      try {
        setIsLoading(true);
        const response = await findOneReturn(Number(id));
        setReturnData(response.data);
      } catch (err: unknown) {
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
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/article-returns/pending-returns")}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" /> Retour
          </Button>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Détails du retour — #{returnData.id}
          </h1>
        </div>

        <div className="flex gap-2">
          <Button
            variant="destructive"
            onClick={() => setShowDeleteModal(true)}
            disabled={isOperating}
            className="gap-2"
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
            className="gap-2"
          >
            {isConfirming ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle className="h-4 w-4" />
            )}
            Confirmer le retour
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

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="basic" disabled={isOperating} className="gap-2">
            <Info className="h-4 w-4" /> Informations
          </TabsTrigger>
          <TabsTrigger
            value="products"
            disabled={isOperating}
            className="gap-2"
          >
            <Package className="h-4 w-4" /> Produits retournés
          </TabsTrigger>
        </TabsList>

        <TabsContent value="basic" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 rounded-xl border border-border p-6 bg-card shadow-sm">
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2 text-muted-foreground">
                <Calendar className="h-4 w-4" /> Date
              </label>
              <Input
                type="date"
                value={returnData.date}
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
                  returnData.constructionSite?.name ??
                  returnData.constructionSiteName ??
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
                  returnData.account
                    ? `${returnData.account.firstname} ${returnData.account.lastname}`
                    : "—"
                }
                readOnly
                disabled
                className="bg-muted/50"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2 text-muted-foreground">
                <MessageSquare className="h-4 w-4" /> Observation
              </label>
              <Textarea
                value={returnData.observation || "—"}
                readOnly
                disabled
                rows={3}
                className="bg-muted/50 cursor-default resize-none"
              />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="products" className="mt-6 space-y-4">
          {!returnData.returnItems || returnData.returnItems.length === 0 ? (
            <div className="rounded-xl border border-border p-8 bg-card shadow-sm text-center">
              <Package className="h-8 w-8 text-muted-foreground/40 mx-auto mb-3" />
              <p className="text-muted-foreground">Aucun produit retourné</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {returnData.returnItems.map((item, index) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-border p-5 bg-card shadow-sm space-y-3"
                >
                  <h4 className="text-sm font-semibold flex items-center gap-2">
                    <Package className="h-4 w-4 text-primary" />
                    Produit {index + 1}
                  </h4>
                  <div className="space-y-1.5">
                    <label className="text-xs text-muted-foreground">
                      Produit
                    </label>
                    <Input
                      value={item.product?.name ?? "—"}
                      readOnly
                      disabled
                      className="bg-muted/50"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs text-muted-foreground">
                        Quantité retournée
                      </label>
                      <Input
                        value={Math.trunc(Number(item.returnedStock))}
                        readOnly
                        disabled
                        className="bg-muted/50"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs text-muted-foreground">
                        Raison
                      </label>
                      <Input
                        value={item.reason || "—"}
                        readOnly
                        disabled
                        className="bg-muted/50"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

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
