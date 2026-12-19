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
  FileText,
  Info,
  Calendar,
  Factory,
  User,
  MessageSquare,
  FileDown,
  ExternalLink,
  ArrowLeft,
  Boxes,
} from "lucide-react";
import { findImportById } from "@/services/import-export.service";
import { ImportResponse } from "@/models/import-export.dtos";
import { base_url } from "@/services/axios.client";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";
import {
  useImportDetails,
  ImportDetailsTab,
} from "@/hooks/pending-imports/useImportDetails";

export function PendingImportDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const permissions = useAuthStore((state) => state.permissions);
  const canConfirmImport = permissions?.some(
    (p) => p.name === PermissionName.CONFIRM_IMPORT,
  );
  const canDeleteImport = permissions?.some(
    (p) => p.name === PermissionName.DENY_IMPORT,
  );

  // 1. State for data fetching
  const [importData, setImportData] = useState<ImportResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // 2. ALL hooks must be called unconditionally at the top level
  // We pass importData (which might be null) to the hook.
  // The hook should handle null data internally or we provide a fallback.
  const {
    activeTab,
    setActiveTab,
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
  } = useImportDetails(importData, () => navigate("/imports/pending"));

  useEffect(() => {
    async function loadImport() {
      try {
        setIsLoading(true);
        const response = await findImportById(Number(id));
        setImportData(response.data);
      } catch (err: any) {
        setFetchError(
          err.response?.data?.message ||
            "Erreur lors du chargement de l'entrée",
        );
      } finally {
        setIsLoading(false);
      }
    }
    loadImport();
  }, [id]);

  const getFileName = (filePath: string | null): string | null => {
    if (!filePath) return null;
    const parts = filePath.split("/");
    return parts[parts.length - 1] || null;
  };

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

  if (!importData || fetchError) {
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
          <Button onClick={() => navigate("/imports/pending")}>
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
            onClick={() => navigate("/imports/pending")}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" /> Retour
          </Button>
          <h1 className="text-2xl font-bold tracking-tight">
            Détails de l'entrée — #{importData.id}
          </h1>
        </div>

        <div className="flex gap-2">
          {canDeleteImport && (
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
          )}
          {canConfirmImport && (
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
              Confirmer l'entrée
            </Button>
          )}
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
        onValueChange={(v) => setActiveTab(v as ImportDetailsTab)}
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

        <TabsContent value="basic" className="mt-6">
          <div className="grid grid-cols-1 gap-x-4 gap-y-5 rounded-xl border border-border bg-card p-6 shadow-sm sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2 text-muted-foreground">
                <Calendar className="h-4 w-4" /> Date
              </label>
              <Input
                type="date"
                value={importData.date}
                readOnly
                disabled
                className="bg-muted/50"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2 text-muted-foreground">
                <User className="h-4 w-4" /> Fournisseur
              </label>
              <Input
                value={importData.supplier?.name ?? "—"}
                readOnly
                disabled
                className="bg-muted/50"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2 text-muted-foreground">
                <Factory className="h-4 w-4" /> Fabricant
              </label>
              <Input
                value={importData.manufacturer?.name ?? "—"}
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
                value={importData.observation || "—"}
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
              <Package className="h-4 w-4 text-primary" />
              Produits importés
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produit</TableHead>
                  <TableHead className="text-right">Quantité</TableHead>
                  <TableHead className="text-right">
                    Prix Unitaire (TND)
                  </TableHead>
                  <TableHead className="text-right">Total (TND)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {importData.importItems.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="text-center py-8 text-muted-foreground"
                    >
                      Aucun produit associé
                    </TableCell>
                  </TableRow>
                ) : (
                  importData.importItems.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">
                        {item.product?.name ?? "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        {Math.trunc(Number(item.enteredStock))}
                      </TableCell>
                      <TableCell className="text-right">
                        {item.unitPrice}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {(item.enteredStock * item.unitPrice).toLocaleString()}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="documents" className="mt-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-border bg-card space-y-3">
              <label className="text-sm font-medium flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" /> Bon de commande
              </label>
              {importData.bonDeCommande ? (
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border border-border">
                  <div className="flex items-center gap-3 truncate">
                    <FileDown className="h-5 w-5 shrink-0" />
                    <span className="text-sm truncate">
                      {getFileName(importData.bonDeCommande)}
                    </span>
                  </div>
                  <a
                    href={`${base_url}/uploads/${importData.bonDeCommande}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary hover:underline flex items-center gap-1 text-sm"
                  >
                    <ExternalLink className="h-4 w-4" /> Voir
                  </a>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground italic">
                  Aucun fichier joint
                </p>
              )}
            </div>
            <div className="p-4 rounded-xl border border-border bg-card space-y-3">
              <label className="text-sm font-medium flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" /> Bon de livraison
              </label>
              {importData.bonDeLivraison ? (
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border border-border">
                  <div className="flex items-center gap-3 truncate">
                    <FileDown className="h-5 w-5 shrink-0" />
                    <span className="text-sm truncate">
                      {getFileName(importData.bonDeLivraison)}
                    </span>
                  </div>
                  <a
                    href={`${base_url}/uploads/${importData.bonDeLivraison}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary hover:underline flex items-center gap-1 text-sm"
                  >
                    <ExternalLink className="h-4 w-4" /> Voir
                  </a>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground italic">
                  Aucun fichier joint
                </p>
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <ConfirmDeleteModal
        title="Supprimer l'entrée"
        description={`Voulez-vous vraiment supprimer l'entrée #${importData.id} ? Cette action est irréversible.`}
        onOpenChange={setShowDeleteModal}
        onConfirm={handleConfirmDelete}
        open={showDeleteModal}
      />
      <ConfirmActionModal
        title="Confirmer l'entrée"
        description={`Voulez-vous vraiment confirmer l'entrée #${importData.id} ? Cette action est irréversible.`}
        onOpenChange={setShowConfirmModal}
        onConfirm={handleConfirm}
        open={showConfirmModal}
      />
    </DashboardLayout>
  );
}