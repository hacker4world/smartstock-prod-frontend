import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import {
  AlignLeft,
  ArrowLeft,
  FileCode2,
  Info,
  Loader2,
  Plus,
  Power,
  WandSparkles,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  AI_PRIMARY_BUTTON_CLASS,
  AI_SWITCH_CLASS,
  AiFormActions,
  AiFormSection,
  AiPageHeader,
  AiSummaryCard,
} from "@/components/ai/AiPageChrome";
import { RichMarkdownEditor } from "@/components/ai/RichMarkdownEditor";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { createAiSkill } from "@/services/ai-skills.service";

const skillSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Le nom de la compétence est requis")
    .max(255, "Le nom ne doit pas dépasser 255 caractères"),
  description: z
    .string()
    .trim()
    .min(1, "La description est requise")
    .max(2000, "La description ne doit pas dépasser 2000 caractères"),
  content: z
    .string()
    .trim()
    .min(1, "Le contenu de la compétence est requis"),
  enabled: z.boolean().default(true),
});

type SkillFormValues = z.infer<typeof skillSchema>;

function extractErrorMessage(err: unknown): string {
  if (isAxiosError(err) && err.response?.data?.message) {
    const message = err.response.data.message;
    return Array.isArray(message) ? message.join(", ") : String(message);
  }
  return "Une erreur est survenue lors de la création de la compétence.";
}

export function CreateAiSkillPage() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<SkillFormValues>({
    resolver: zodResolver(skillSchema),
    defaultValues: {
      name: "",
      description: "",
      content: "",
      enabled: true,
    },
  });

  const watchedName = form.watch("name");
  const watchedDescription = form.watch("description");
  const watchedContent = form.watch("content");
  const watchedEnabled = form.watch("enabled");

  const handleCancel = () => {
    navigate("/config/ai/skills");
  };

  const onSubmit = async (values: SkillFormValues) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await createAiSkill({
        name: values.name,
        description: values.description,
        content: values.content,
        enabled: values.enabled,
      });
      toast.success("Compétence créée avec succès");
      navigate(`/config/ai/skills/${response.data.id}`);
    } catch (err) {
      const message = extractErrorMessage(err);
      setError(message);
      toast.error("Impossible de créer la compétence", {
        description: message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const contentCharCount = watchedContent?.length ?? 0;

  return (
    <DashboardLayout>
      <div className="w-full pb-16">
        <AiPageHeader
          title="Créer une compétence"
          badge="Nouveau skill"
          badgeIcon={<WandSparkles className="h-2.5 w-2.5" />}
          description="Définissez le nom, la description et les instructions Markdown de la compétence pour guider l'assistant SmartStock AI."
          actions={
            <Button
              variant="outline"
              onClick={handleCancel}
              disabled={isLoading}
              className="h-10 shrink-0 gap-2 border-border shadow-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              Retour aux compétences
            </Button>
          }
        />

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            {error && (
              <div className="mb-6">
                <StatusBanner
                  variant="danger"
                  title="Erreur de création de la compétence"
                  description={error}
                />
              </div>
            )}

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
              {/* ── Main form column ────────────────────────── */}
              <div className="space-y-6">
                <AiFormSection
                  step="01"
                  icon={<WandSparkles className="h-5 w-5" />}
                  title="Informations générales"
                  description="Identifiez clairement la compétence et décrivez son rôle pour l'assistant IA."
                  accent="from-cyan-500 to-indigo-500"
                >
                  <div className="grid grid-cols-1 gap-5">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <WandSparkles className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-300" />
                            Nom de la compétence
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Ex: Analyse de rupture de stock"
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
                              placeholder="Expliquez brièvement quand et pourquoi utiliser cette compétence..."
                              disabled={isLoading}
                              rows={3}
                              className="resize-y focus-visible:border-cyan-500/40 focus-visible:ring-cyan-500/30"
                              {...field}
                            />
                          </FormControl>
                          <FormDescription className="text-xs">
                            Cette description aide à identifier rapidement la
                            compétence dans la liste.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="enabled"
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-between gap-4 rounded-xl border border-cyan-500/20 bg-gradient-to-r from-cyan-500/[0.06] via-indigo-500/[0.04] to-fuchsia-500/[0.06] px-4 py-3.5">
                          <div className="space-y-0.5">
                            <FormLabel className="flex items-center gap-2 text-sm font-medium">
                              <Power className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-300" />
                              Activer la compétence
                            </FormLabel>
                            <FormDescription className="text-xs">
                              Une compétence active est immédiatement disponible
                              pour l'assistant IA.
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              disabled={isLoading}
                              className={AI_SWITCH_CLASS}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                </AiFormSection>

                <AiFormSection
                  step="02"
                  icon={<FileCode2 className="h-5 w-5" />}
                  title="Contenu de la compétence"
                  description="Rédigez les instructions détaillées avec l'éditeur Markdown enrichi."
                  accent="from-indigo-500 to-fuchsia-500"
                >
                  <FormField
                    control={form.control}
                    name="content"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <RichMarkdownEditor
                            name={field.name}
                            value={field.value}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                            disabled={isLoading}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </AiFormSection>

                <AiFormActions note="Le nom, la description et le contenu sont obligatoires.">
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
                      <Plus className="h-4 w-4" />
                    )}
                    Créer la compétence
                  </Button>
                </AiFormActions>
              </div>

              {/* ── Summary sidebar ─────────────────────────── */}
              <aside className="lg:sticky lg:top-6">
                <AiSummaryCard>
                  <SummaryRow
                    icon={
                      <WandSparkles className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-300" />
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
                      <FileCode2 className="h-3.5 w-3.5 text-fuchsia-500 dark:text-fuchsia-300" />
                    }
                    label="Contenu"
                    value={
                      contentCharCount > 0 ? `${contentCharCount} car.` : ""
                    }
                    placeholder="Vide"
                  />
                  <SummaryRow
                    icon={
                      <Power className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-300" />
                    }
                    label="Statut"
                    value={watchedEnabled ? "Active" : "Inactive"}
                    placeholder="Active"
                  />
                </AiSummaryCard>

                <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-dashed border-cyan-500/30 bg-cyan-500/[0.06] px-4 py-3.5">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-300" />
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Le compteur d'utilisations démarre à 0 et sera mis à jour
                    lorsque la compétence est mobilisée.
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
