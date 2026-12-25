import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import {
  AlignLeft,
  Download,
  ExternalLink,
  FileText,
  Filter,
  HardDrive,
  Loader2,
  Paperclip,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  AI_CARD_CLASS,
  AI_HERO_CARD_CLASS,
  AI_PRIMARY_BUTTON_CLASS,
  AiGlowBackdrop,
  AiPageHeader,
} from "@/components/ai/AiPageChrome";
import { StatusBanner } from "@/components/reusables/status-banner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { AiDocument } from "@/models/AiDocument.model";
import {
  deleteAiDocument,
  formatFileSize,
  getAiDocumentUrl,
  getAllAiDocuments,
} from "@/services/ai-documents.service";

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const parsed = parseISO(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return format(parsed, "dd MMMM yyyy", { locale: fr });
}

export function AiDocuments() {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState<AiDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const [documentToDelete, setDocumentToDelete] = useState<AiDocument | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchDocuments = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await getAllAiDocuments();
      setDocuments(response.data || []);
    } catch (err) {
      console.error("Erreur lors de la récupération des documents:", err);
      setError(
        "Impossible de charger la liste des documents gérés pour le moment.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const trimmedSearch = searchQuery.trim();
  const isFiltered = trimmedSearch.length > 0;

  const filteredDocuments = useMemo(() => {
    const query = trimmedSearch.toLowerCase();
    if (!query) return documents;
    return documents.filter(
      (doc) =>
        doc.name.toLowerCase().includes(query) ||
        doc.description.toLowerCase().includes(query) ||
        doc.originalName.toLowerCase().includes(query),
    );
  }, [documents, trimmedSearch]);

  const totalSize = useMemo(
    () => documents.reduce((sum, doc) => sum + (doc.size ?? 0), 0),
    [documents],
  );

  const handleConfirmDelete = async () => {
    if (!documentToDelete) return;
    setIsDeleting(true);
    try {
      await deleteAiDocument(documentToDelete.id);
      toast.success(`Document « ${documentToDelete.name} » supprimé`);
      setDocuments((prev) =>
        prev.filter((item) => item.id !== documentToDelete.id),
      );
      setDocumentToDelete(null);
    } catch (err) {
      console.error("Erreur lors de la suppression du document:", err);
      toast.error("Impossible de supprimer le document");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="w-full pb-16">
        {/* ── Page header ─────────────────────────────────── */}
        <AiPageHeader
          title="Documents gérés"
          badge="Base documentaire"
          badgeIcon={<FileText className="h-2.5 w-2.5" />}
          description="Centralisez les fichiers de référence téléversés et mis à la disposition de l'assistant SmartStock AI."
          actions={
            <>
              <Button
                onClick={fetchDocuments}
                variant="outline"
                disabled={isLoading}
                className="h-10 gap-2 border-border shadow-sm"
              >
                <RefreshCw
                  className={cn("h-4 w-4", isLoading && "animate-spin")}
                />
                Actualiser
              </Button>
              <Button
                onClick={() => navigate("/config/ai/documents/create")}
                className={cn("h-10 gap-2", AI_PRIMARY_BUTTON_CLASS)}
              >
                <Upload className="h-4 w-4" />
                Ajouter un document
              </Button>
            </>
          }
        />

        {/* ── Hero search & stats toolbar ─────────────────── */}
        <section className={cn("mb-6 p-4 sm:p-5", AI_HERO_CARD_CLASS)}>
          <AiGlowBackdrop />
          <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full sm:max-w-md sm:flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cyan-600/70 dark:text-cyan-300/70" />
              <Input
                placeholder="Rechercher par nom, description ou fichier"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                disabled={isLoading}
                className="h-10 border-border/70 bg-background/80 pl-9 pr-9 shadow-sm backdrop-blur-sm focus-visible:border-cyan-500/40 focus-visible:ring-1 focus-visible:ring-cyan-500/30"
              />
              {isLoading ? (
                <Loader2 className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-cyan-500" />
              ) : searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Effacer la recherche"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-3 py-1 text-[11px] font-semibold tabular-nums text-cyan-700 dark:text-cyan-300">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-500 shadow-[0_0_8px_rgba(34,211,238,0.9)]" />
                {documents.length} document{documents.length !== 1 ? "s" : ""}
              </span>
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-fuchsia-500/25 bg-fuchsia-500/10 px-3 py-1 text-[11px] font-semibold tabular-nums text-fuchsia-700 dark:text-fuchsia-300">
                <HardDrive className="h-3 w-3" />
                {formatFileSize(totalSize)}
              </span>
            </div>
          </div>
        </section>

        {/* Error Banner */}
        {error && (
          <div className="mb-6">
            <StatusBanner variant="danger" title="Erreur" description={error} />
          </div>
        )}

        {/* Filtered List Indicator */}
        {isFiltered && (
          <div className="mb-6 rounded-xl border border-cyan-500/25 bg-gradient-to-r from-cyan-500/[0.08] via-indigo-500/[0.06] to-fuchsia-500/[0.08] px-4 py-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2 text-sm text-cyan-700 dark:text-cyan-300">
                <Filter className="h-4 w-4" />
                <span className="font-medium">Liste filtrée</span>
                <span className="text-foreground/70">
                  — {filteredDocuments.length} document
                  {filteredDocuments.length !== 1 ? "s" : ""} trouvé
                  {filteredDocuments.length !== 1 ? "s" : ""}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/25 bg-background py-1 pl-2.5 pr-1 text-xs font-medium text-foreground shadow-sm">
                  <span className="text-muted-foreground">Recherche :</span>
                  {trimmedSearch}
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Retirer le filtre de recherche"
                    className="rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSearchQuery("")}
                className="h-8 gap-1.5 self-start text-xs text-cyan-700 hover:bg-cyan-500/10 dark:text-cyan-300 sm:self-auto"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Réinitialiser
              </Button>
            </div>
          </div>
        )}

        {/* ── Documents Table ─────────────────────────────── */}
        <div className={cn("relative overflow-hidden", AI_CARD_CLASS)}>
          {isLoading && documents.length > 0 && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/60 backdrop-blur-[1px]">
              <div className="flex items-center gap-2 rounded-full border border-cyan-500/30 bg-card px-4 py-2 text-xs font-medium text-cyan-700 shadow-sm dark:text-cyan-300">
                <Loader2 className="h-4 w-4 animate-spin" />
                Mise à jour...
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full caption-bottom text-sm">
              <thead className="[&_tr]:border-b">
                <tr className="border-b border-border/60 bg-gradient-to-r from-cyan-500/[0.04] via-indigo-500/[0.03] to-fuchsia-500/[0.04]">
                  <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-cyan-600 dark:text-cyan-300" />
                      <span className="text-[11px] font-semibold uppercase tracking-wider">
                        Document
                      </span>
                    </div>
                  </th>
                  <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <AlignLeft className="h-4 w-4 text-indigo-500 dark:text-indigo-300" />
                      <span className="text-[11px] font-semibold uppercase tracking-wider">
                        Description
                      </span>
                    </div>
                  </th>
                  <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <Paperclip className="h-4 w-4 text-fuchsia-500 dark:text-fuchsia-300" />
                      <span className="text-[11px] font-semibold uppercase tracking-wider">
                        Fichier
                      </span>
                    </div>
                  </th>
                  <th className="h-12 px-6 text-right align-middle font-medium text-muted-foreground">
                    <span className="text-[11px] font-semibold uppercase tracking-wider">
                      Actions
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {isLoading && documents.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-14 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <Loader2 className="h-8 w-8 animate-spin text-cyan-500" />
                        <p className="text-sm text-muted-foreground">
                          Chargement des documents...
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : filteredDocuments.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-16 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-500/25 bg-gradient-to-br from-cyan-500/15 via-indigo-500/10 to-fuchsia-500/15 text-cyan-600 dark:text-cyan-300">
                          <FileText className="h-7 w-7" />
                        </div>
                        <p className="text-sm font-semibold text-foreground">
                          Aucun document trouvé
                        </p>
                        <p className="max-w-sm text-xs text-muted-foreground">
                          {isFiltered
                            ? "Aucun document ne correspond à votre recherche actuelle."
                            : "Aucun fichier n'a encore été téléversé. Ajoutez votre premier document pour commencer."}
                        </p>
                        {isFiltered ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSearchQuery("")}
                            className="mt-1 gap-2"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Réinitialiser la recherche
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() =>
                              navigate("/config/ai/documents/create")
                            }
                            className={cn("mt-1 gap-2", AI_PRIMARY_BUTTON_CLASS)}
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Ajouter un document
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredDocuments.map((doc) => {
                    const fileUrl = getAiDocumentUrl(doc.filePath);
                    return (
                      <tr
                        key={doc.id}
                        className="group transition-colors hover:bg-gradient-to-r hover:from-cyan-500/[0.04] hover:via-transparent hover:to-fuchsia-500/[0.04]"
                      >
                        <td className="px-6 py-4 align-middle">
                          <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-500/25 bg-gradient-to-br from-cyan-500/15 via-indigo-500/10 to-fuchsia-500/15 text-cyan-600 dark:text-cyan-300">
                              <FileText className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-medium text-foreground">
                                {doc.name}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">
                                Document #{doc.id}
                                {doc.createdAt
                                  ? ` · ajouté le ${formatDate(doc.createdAt)}`
                                  : ""}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="max-w-md px-6 py-4 align-middle">
                          <p
                            className="line-clamp-2 text-sm text-muted-foreground"
                            title={doc.description}
                          >
                            {doc.description}
                          </p>
                        </td>

                        <td className="px-6 py-4 align-middle">
                          <div className="flex flex-col gap-1">
                            <a
                              href={fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex max-w-[240px] items-center gap-1.5 truncate text-xs font-medium text-cyan-700 hover:underline dark:text-cyan-300"
                              title={doc.originalName}
                            >
                              <Paperclip className="h-3 w-3 shrink-0" />
                              <span className="truncate">
                                {doc.originalName}
                              </span>
                            </a>
                            <span className="inline-flex w-fit items-center rounded-full border border-fuchsia-500/20 bg-fuchsia-500/10 px-2 py-px text-[10px] font-semibold tabular-nums text-fuchsia-700 dark:text-fuchsia-300">
                              {formatFileSize(doc.size)}
                            </span>
                          </div>
                        </td>

                        <td className="px-6 py-4 text-right align-middle">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              asChild
                              title="Ouvrir le fichier"
                              className="h-8 w-8 p-0 text-muted-foreground hover:bg-cyan-500/10 hover:text-cyan-600 dark:hover:text-cyan-300"
                            >
                              <a
                                href={fileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <ExternalLink className="h-4 w-4" />
                                <span className="sr-only">Ouvrir</span>
                              </a>
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              asChild
                              title="Télécharger le fichier"
                              className="h-8 w-8 p-0 text-muted-foreground hover:bg-indigo-500/10 hover:text-indigo-600 dark:hover:text-indigo-300"
                            >
                              <a href={fileUrl} download={doc.originalName}>
                                <Download className="h-4 w-4" />
                                <span className="sr-only">Télécharger</span>
                              </a>
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDocumentToDelete(doc)}
                              title="Supprimer le document"
                              className="h-8 w-8 p-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                              <span className="sr-only">Supprimer</span>
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Dashed summary footer */}
        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-dashed border-border bg-muted/20 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border/60 bg-card text-indigo-500 dark:text-indigo-300">
              <Sparkles className="h-4 w-4" />
            </span>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {documents.length} document{documents.length !== 1 ? "s" : ""}{" "}
              enregistré{documents.length !== 1 ? "s" : ""} (
              {formatFileSize(totalSize)}) — les fichiers sont hébergés dans{" "}
              <code className="font-mono text-foreground/80">
                uploads/ai-documents
              </code>
              .
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-medium tabular-nums text-indigo-700 dark:text-indigo-300">
            <FileText className="h-3 w-3" />
            {filteredDocuments.length} affiché
            {filteredDocuments.length !== 1 ? "s" : ""}
          </span>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <AlertDialog
        open={!!documentToDelete}
        onOpenChange={(open) => {
          if (!open) setDocumentToDelete(null);
        }}
      >
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer le document ?</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir supprimer le document{" "}
              <span className="font-semibold text-foreground">
                {documentToDelete?.name}
              </span>{" "}
              ? Le fichier téléversé sera également supprimé du serveur. Cette
              action est irréversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting} className="mt-0">
              Annuler
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void handleConfirmDelete()}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Suppression...
                </>
              ) : (
                "Supprimer définitivement"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
