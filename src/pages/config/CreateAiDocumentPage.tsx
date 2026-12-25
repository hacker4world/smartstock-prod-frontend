import { useRef, useState, type DragEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import {
  AlignLeft,
  ArrowLeft,
  FileText,
  Info,
  Loader2,
  Paperclip,
  Upload,
  X,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  AI_PRIMARY_BUTTON_CLASS,
  AiFormActions,
  AiFormSection,
  AiPageHeader,
  AiSummaryCard,
} from "@/components/ai/AiPageChrome";
import { StatusBanner } from "@/components/reusables/status-banner";
import { ProductSummaryRow as SummaryRow } from "@/components/reusables/ProductFormLayout";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  createAiDocument,
  formatFileSize,
} from "@/services/ai-documents.service";

const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024;
const ACCEPTED_EXTENSIONS =
  ".pdf,.txt,.md,.csv,.json,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.webp";

const documentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Le nom du document est requis")
    .max(255, "Le nom ne doit pas dépasser 255 caractères"),
  description: z
    .string()
    .trim()
    .min(1, "La description est requise")
    .max(2000, "La description ne doit pas dépasser 2000 caractères"),
});

type DocumentFormValues = z.infer<typeof documentSchema>;

function extractErrorMessage(err: unknown): string {
  if (isAxiosError(err) && err.response?.data?.message) {
    const message = err.response.data.message;
    return Array.isArray(message) ? message.join(", ") : String(message);
  }
  return "Une erreur est survenue lors du téléversement du document.";
}

export function CreateAiDocumentPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<DocumentFormValues>({
    resolver: zodResolver(documentSchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  const watchedName = form.watch("name");
  const watchedDescription = form.watch("description");

  const validateAndSelectFile = (file: File | null | undefined) => {
    if (!file) return;
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setFileError("Le fichier dépasse la taille maximale autorisée de 20 Mo.");
      setSelectedFile(null);
      return;
    }
    setFileError(null);
    setSelectedFile(file);

    if (!form.getValues("name").trim()) {
      const nameWithoutExt = file.name.replace(/\.[^.]+$/, "");
      if (nameWithoutExt) {
        form.setValue("name", nameWithoutExt, { shouldValidate: true });
      }
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (isLoading) return;
    validateAndSelectFile(event.dataTransfer.files?.[0]);
  };

  const handleClearFile = () => {
    setSelectedFile(null);
    setFileError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleCancel = () => {
    navigate("/config/ai/documents");
  };

  const onSubmit = async (values: DocumentFormValues) => {
    if (!selectedFile) {
      setFileError("Veuillez sélectionner un fichier à téléverser.");
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      await createAiDocument({
        name: values.name,
        description: values.description,
        file: selectedFile,
      });
      toast.success("Document téléversé avec succès");
      navigate("/config/ai/documents");
    } catch (err) {
      const message = extractErrorMessage(err);
      setError(message);
      toast.error("Impossible de téléverser le document", {
        description: message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="w-full pb-16">
        <AiPageHeader
          title="Ajouter un document"
          badge="Téléversement"
          badgeIcon={<Upload className="h-2.5 w-2.5" />}
          description="Téléversez un fichier de référence avec son nom et sa description pour l'assistant SmartStock AI."
          actions={
            <Button
              variant="outline"
              onClick={handleCancel}
              disabled={isLoading}
              className="h-10 shrink-0 gap-2 border-border shadow-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              Retour aux documents
            </Button>
          }
        />

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            {error && (
              <div className="mb-6">
                <StatusBanner
                  variant="danger"
                  title="Erreur lors du téléversement"
                  description={error}
                />
              </div>
            )}

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
              {/* ── Main form column ────────────────────────── */}
              <div className="space-y-6">
                <AiFormSection
                  step="01"
                  icon={<FileText className="h-5 w-5" />}
                  title="Informations du document"
                  description="Indiquez un nom explicite et une description claire pour faciliter l'identification du fichier."
                  accent="from-cyan-500 to-indigo-500"
                >
                  <div className="grid grid-cols-1 gap-5">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <FileText className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-300" />
                            Nom du document
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Ex: Procédure de gestion des entrées"
                              disabled={isLoading}
                              className="h-11 focus-visible:border-cyan-500/40 focus-visible:ring-cyan-500/30"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <AlignLeft className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-300" />
                            Description
                          </FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Décrivez le contenu et l'usage de ce document..."
                              disabled={isLoading}
                              rows={4}
                              className="resize-y focus-visible:border-cyan-500/40 focus-visible:ring-cyan-500/30"
                              {...field}
                            />
                          </FormControl>
                          <FormDescription className="text-xs">
                            Cette description sera affichée dans la liste des
                            documents gérés.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </AiFormSection>

                <AiFormSection
                  step="02"
                  icon={<Upload className="h-5 w-5" />}
                  title="Fichier à téléverser"
                  description="Glissez-déposez un fichier ou sélectionnez-le depuis votre appareil (20 Mo maximum)."
                  accent="from-indigo-500 to-fuchsia-500"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={ACCEPTED_EXTENSIONS}
                    disabled={isLoading}
                    className="hidden"
                    onChange={(event) => {
                      validateAndSelectFile(event.target.files?.[0]);
                    }}
                  />

                  {selectedFile ? (
                    <div className="flex items-center justify-between gap-4 rounded-xl border border-cyan-500/30 bg-gradient-to-r from-cyan-500/[0.08] via-indigo-500/[0.05] to-fuchsia-500/[0.08] p-4 shadow-[0_14px_34px_-26px_rgba(34,211,238,0.8)]">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-indigo-500 text-white shadow-sm">
                          <Paperclip className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">
                            {selectedFile.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatFileSize(selectedFile.size)}
                            {selectedFile.type ? ` · ${selectedFile.type}` : ""}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isLoading}
                          onClick={() => fileInputRef.current?.click()}
                          className="border-border/70 bg-background/80"
                        >
                          Remplacer
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isLoading}
                          onClick={handleClearFile}
                          aria-label="Retirer le fichier"
                          className="h-8 w-8 p-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        if (!isLoading) fileInputRef.current?.click();
                      }}
                      onKeyDown={(event) => {
                        if (
                          !isLoading &&
                          (event.key === "Enter" || event.key === " ")
                        ) {
                          event.preventDefault();
                          fileInputRef.current?.click();
                        }
                      }}
                      onDragOver={(event) => {
                        event.preventDefault();
                        if (!isLoading) setIsDragging(true);
                      }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={handleDrop}
                      className={cn(
                        "group flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition-all duration-300",
                        isDragging
                          ? "border-cyan-500 bg-gradient-to-r from-cyan-500/10 via-indigo-500/10 to-fuchsia-500/10 shadow-[0_14px_34px_-24px_rgba(34,211,238,0.8)]"
                          : fileError
                            ? "border-destructive/50 bg-destructive/5"
                            : "border-border bg-muted/20 hover:border-cyan-500/40 hover:bg-gradient-to-r hover:from-cyan-500/[0.04] hover:via-indigo-500/[0.03] hover:to-fuchsia-500/[0.04]",
                        isLoading && "pointer-events-none opacity-60",
                      )}
                    >
                      <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-500/25 bg-gradient-to-br from-cyan-500/15 via-indigo-500/10 to-fuchsia-500/15 text-cyan-600 transition-transform duration-300 group-hover:scale-105 dark:text-cyan-300">
                        <Upload className="h-6 w-6" />
                      </span>
                      <p className="text-sm font-medium text-foreground">
                        Cliquez pour sélectionner un fichier ou glissez-le ici
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        PDF, TXT, MD, CSV, JSON, Word, Excel, PowerPoint, PNG,
                        JPG, WEBP — max 20 Mo
                      </p>
                    </div>
                  )}

                  {fileError && (
                    <p className="mt-2 text-sm font-medium text-destructive">
                      {fileError}
                    </p>
                  )}
                </AiFormSection>

                <AiFormActions note="Le nom, la description et le fichier sont obligatoires.">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCancel}
                    disabled={isLoading}
                    className="h-10 px-6"
                  >
                    Annuler
                  </Button>
                  <Button
                    type="submit"
                    disabled={isLoading}
                    className={cn("h-10 gap-2 px-6", AI_PRIMARY_BUTTON_CLASS)}
                  >
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    Téléverser le document
                  </Button>
                </AiFormActions>
              </div>

              {/* ── Summary sidebar ─────────────────────────── */}
              <aside className="lg:sticky lg:top-6">
                <AiSummaryCard>
                  <SummaryRow
                    icon={
                      <FileText className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-300" />
                    }
                    label="Nom"
                    value={watchedName?.trim() ?? ""}
                    placeholder="Non renseigné"
                  />
                  <SummaryRow
                    icon={
                      <AlignLeft className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-300" />
                    }
                    label="Description"
                    value={watchedDescription?.trim() ?? ""}
                    placeholder="Non renseignée"
                  />
                  <SummaryRow
                    icon={
                      <Paperclip className="h-3.5 w-3.5 text-fuchsia-500 dark:text-fuchsia-300" />
                    }
                    label="Fichier"
                    value={selectedFile?.name ?? ""}
                    placeholder="Aucun fichier"
                  />
                  <SummaryRow
                    icon={
                      <Upload className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-300" />
                    }
                    label="Taille"
                    value={selectedFile ? formatFileSize(selectedFile.size) : ""}
                    placeholder="—"
                  />
                </AiSummaryCard>

                <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-dashed border-cyan-500/30 bg-cyan-500/[0.06] px-4 py-3.5">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-300" />
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Le fichier sera stocké sur le serveur dans le répertoire{" "}
                    <code className="font-mono text-foreground/80">
                      uploads/ai-documents
                    </code>{" "}
                    et enregistré avec ses métadonnées.
                  </p>
                </div>
              </aside>
            </div>
          </form>
        </Form>
      </div>
    </DashboardLayout>
  );
}
