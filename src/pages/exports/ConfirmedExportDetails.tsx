import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusBanner } from "@/components/reusables/status-banner";
import { ConfirmDeleteModal } from "@/components/reusables/DeleteConfirmation";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Loader2,
  Trash2,
  Package,
  FileText,
  Calendar,
  User,
  MessageSquare,
  ArrowUpDown,
  Warehouse,
  HardHat,
  ArrowUpRight,
  Building2,
  MapPin,
  FileBadge,
  UserCircle,
  Truck,
  IdCard,
  ArrowLeft,
  ExternalLink,
  Info,
  Boxes,
} from "lucide-react";
import { findOneExport, removeExport } from "@/services/export.service";
import {
  ExportEntity,
  ExportType,
  EXPORT_TYPE_BADGE_CLASSES,
  EXPORT_TYPE_ICONS,
  EXPORT_TYPE_LABELS,
} from "@/models/export.model";
import { base_url } from "@/services/axios.client";

export function ConfirmedExportDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // 1. State for data fetching
  const [exportData, setExportData] = useState<ExportEntity | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<
    "basic" | "type-details" | "products"
  >("basic");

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
      try {
        setIsLoading(true);
        const response = await findOneExport(Number(id));
        setExportData(response.data);
      } catch (err: any) {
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

  const isOperating = isDeleting;
  const ExportTypeIcon = exportData.exportType
    ? EXPORT_TYPE_ICONS[exportData.exportType]
    : null;

  // Build the document URL
  const ficheExpedition = exportData.ficheExpedition;
  const docUrl = ficheExpedition
    ? `${base_url}/uploads/sorties/${exportData.id}/${ficheExpedition}`
    : null;

  return (
    <DashboardLayout>
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/exports/confirmed")}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" /> Retour
          </Button>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Détails de la sortie confirmée — #{exportData.id}
            </h1>
            {exportData.exportType && ExportTypeIcon && (
              <Badge
                variant="outline"
                className={`inline-flex items-center font-medium ${EXPORT_TYPE_BADGE_CLASSES[exportData.exportType]}`}
              >
                <ExportTypeIcon className="h-4 w-4" />
                {EXPORT_TYPE_LABELS[exportData.exportType]}
              </Badge>
            )}
          </div>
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
            Supprimer la sortie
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
        onValueChange={(v) =>
          setActiveTab(v as "basic" | "type-details" | "products")
        }
        className="mx-auto w-full max-w-5xl"
      >
        <TabsList className="grid w-full max-w-lg grid-cols-3">
          <TabsTrigger value="basic" className="gap-2">
            <Info className="h-4 w-4" /> Informations
          </TabsTrigger>
          <TabsTrigger value="type-details" className="gap-2">
            <MapPin className="h-4 w-4" /> Destination
          </TabsTrigger>
          <TabsTrigger value="products" className="gap-2">
            <Boxes className="h-4 w-4" /> Produits
          </TabsTrigger>
        </TabsList>

        <TabsContent value="basic" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 gap-x-4 gap-y-5 rounded-xl border border-border bg-card p-6 shadow-sm sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                Date
              </label>
              <Input
                type="date"
                value={exportData.date}
                readOnly
                disabled
                className="bg-muted/30 cursor-default"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 text-muted-foreground" />
                Magasinier
              </label>
              <Input
                value={
                  exportData.account
                    ? `${exportData.account.firstname} ${exportData.account.lastname}`
                    : "—"
                }
                readOnly
                disabled
                className="bg-muted/30 cursor-default"
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                <MessageSquare className="h-3.5 w-3.5 text-muted-foreground" />
                Observation
              </label>
              <Textarea
                value={exportData.observation || "—"}
                readOnly
                disabled
                rows={3}
                className="bg-muted/30 cursor-default resize-none"
              />
            </div>
          </div>

          {/* Documents section */}
          {docUrl && (
            <div className="rounded-xl border border-border p-6 bg-card shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <FileText className="h-5 w-5 text-blue-600" />
                <h3 className="text-base font-semibold text-foreground">
                  Documents générés
                </h3>
              </div>
              <div className="rounded-lg border p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-blue-600" />
                  <div>
                    <p className="text-sm font-medium">Fiche d'expédition</p>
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
            </div>
          )}
        </TabsContent>

        <TabsContent value="type-details" className="mt-6">
          <div className="rounded-xl border border-border p-6 bg-card shadow-sm">
            {/* TO_WAREHOUSE */}
          {exportData.exportType === ExportType.TO_WAREHOUSE && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <Warehouse className="h-5 w-5 text-blue-600" />
                <h3 className="text-base font-semibold text-foreground">
                  Destination : Dépôt
                </h3>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                  <Warehouse className="h-3.5 w-3.5 text-muted-foreground" />
                  Dépôt
                </label>
                <Input
                  value={exportData.warehouse?.name ?? "—"}
                  readOnly
                  disabled
                  className="bg-muted/30 cursor-default"
                />
              </div>
            </div>
          )}

          {/* TO_CONSTRUCTION_SITE */}
          {exportData.exportType === ExportType.TO_CONSTRUCTION_SITE && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <HardHat className="h-5 w-5 text-amber-600" />
                <h3 className="text-base font-semibold text-foreground">
                  Destination : Chantier
                </h3>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                  <HardHat className="h-3.5 w-3.5 text-muted-foreground" />
                  Chantier
                </label>
                <Input
                  value={
                  exportData.constructionSite?.name ??
                  exportData.constructionSiteName ??
                  "—"
                }
                  readOnly
                  disabled
                  className="bg-muted/30 cursor-default"
                />
              </div>
            </div>
          )}

          {/* EXTERNAL */}
          {exportData.exportType === ExportType.EXTERNAL && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <ArrowUpRight className="h-5 w-5 text-emerald-600" />
                <h3 className="text-base font-semibold text-foreground">
                  Destination : Externe
                </h3>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                  Nom de l'entreprise
                </label>
                <Input
                  value={exportData.entrepriseName || "—"}
                  readOnly
                  disabled
                  className="bg-muted/30 cursor-default"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                  Adresse
                </label>
                <Input
                  value={exportData.address || "—"}
                  readOnly
                  disabled
                  className="bg-muted/30 cursor-default"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                  <FileBadge className="h-3.5 w-3.5 text-muted-foreground" />
                  Matricule fiscale
                </label>
                <Input
                  value={exportData.matriculeFiscale || "—"}
                  readOnly
                  disabled
                  className="bg-muted/30 cursor-default"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                  <UserCircle className="h-3.5 w-3.5 text-muted-foreground" />
                  Nom du client
                </label>
                <Input
                  value={exportData.clientName || "—"}
                  readOnly
                  disabled
                  className="bg-muted/30 cursor-default"
                />
              </div>

              {/* Transporter section */}
              <div className="pt-4 border-t border-border">
                <div className="flex items-center gap-2 mb-3">
                  <Truck className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium text-foreground">
                    Chauffeur
                  </span>
                  <Badge
                    variant="outline"
                    className={
                      exportData.withTransporter
                        ? "bg-green-50 text-green-700 border-green-200 text-xs"
                        : "bg-gray-50 text-gray-500 border-gray-200 text-xs"
                    }
                  >
                    {exportData.withTransporter ? "Avec" : "Sans"}
                  </Badge>
                </div>

                {exportData.withTransporter && (
                  <>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 text-muted-foreground" />
                        Nom du chauffeur
                      </label>
                      <Input
                        value={exportData.transporterName || "—"}
                        readOnly
                        disabled
                        className="bg-muted/30 cursor-default"
                      />
                    </div>

                    <div className="space-y-2 mt-3">
                      <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                        <IdCard className="h-3.5 w-3.5 text-muted-foreground" />
                        Matricule du chauffeur
                      </label>
                      <Input
                        value={exportData.transporterMatricule || "—"}
                        readOnly
                        disabled
                        className="bg-muted/30 cursor-default"
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
          </div>
        </TabsContent>

        <TabsContent value="products" className="mt-6">
          <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
            <div className="p-4 border-b border-border bg-muted/30 flex items-center gap-2 font-semibold">
              <Package className="h-4 w-4 text-primary" />
              Produits sortis
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produit</TableHead>
                  <TableHead className="text-right">Quantité sortie</TableHead>
                  <TableHead className="text-right">
                    Prix Unitaire (TND)
                  </TableHead>
                  <TableHead className="text-right">Total (TND)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {exportData.exportItems.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="text-center py-8 text-muted-foreground"
                    >
                      Aucun produit associé à cette sortie
                    </TableCell>
                  </TableRow>
                ) : (
                  exportData.exportItems.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">
                        {item.product?.name ?? "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        {Math.trunc(Number(item.exitedStock))}
                      </TableCell>
                      <TableCell className="text-right">
                        {item.unitPrice ? item.unitPrice : "—"}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {(
                          item.exitedStock * (item.unitPrice || 0)
                        ).toLocaleString()}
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

// API call for deletion
/*async function deleteExport(id: number): Promise<void> {
  const response = await fetch(
    `${base_url}/exports/confirmed/${id}`,
    {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
    },
  );

  if (!response.ok) {
    throw new Error("Failed to delete export");
  }
}*/
