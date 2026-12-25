import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { isAxiosError } from "axios";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { toast } from "sonner";
import {
  Activity,
  AlignLeft,
  ArrowLeft,
  CalendarDays,
  Check,
  Clock,
  Code2,
  Copy,
  Eye,
  FileCode2,
  Hash,
  IdCard,
  Info,
  Loader2,
  Pencil,
  Power,
  Save,
  Trash2,
  WandSparkles,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  AI_CARD_CLASS,
  AI_HERO_CARD_CLASS,
  AI_PRIMARY_BUTTON_CLASS,
  AI_SWITCH_CLASS,
  AiFormActions,
  AiFormSection,
  AiGlowBackdrop,
  AiPageHeader,
  AiStatusBadge,
  AiSummaryCard,
} from "@/components/ai/AiPageChrome";
import { MarkdownMessage } from "@/components/ai/MarkdownMessage";
import { RichMarkdownEditor } from "@/components/ai/RichMarkdownEditor";
import { NotFound } from "@/pages/NotFound";
import { StatusBanner } from "@/components/reusables/status-banner";
import { ProductSummaryRow } from "@/components/reusables/ProductFormLayout";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { isNotFoundError, isValidId } from "@/lib/api-error";
import { cn } from "@/lib/utils";
import type { AiSkill } from "@/models/AiSkill.model";
import {
  deleteAiSkill,
  getAiSkillById,
  updateAiSkill,
} from "@/services/ai-skills.service";

type PageTab = "informations" | "modify";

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
  enabled: z.boolean(),
});

type SkillFormValues = z.infer<typeof skillSchema>;

function extractApiErrorMessage(err: unknown, fallback: string): string {
  if (isAxiosError(err)) {
    if (err.response?.data?.message) {
      const message = err.response.data.message;
      return Array.isArray(message) ? message.join(", ") : String(message);
    }
    if (!err.response) {
      return "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.";
    }
  }
  return err instanceof Error ? err.message : fallback;
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const parsed = parseISO(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return format(parsed, "dd MMMM yyyy", { locale: fr });
}

function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const parsed = parseISO(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return format(parsed, "dd MMMM yyyy 'à' HH:mm", { locale: fr });
}

function VitalTile({
  icon,
  label,
  value,
  hint,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-border/70 bg-background/80 p-4 shadow-sm backdrop-blur-sm transition-colors hover:border-cyan-500/25">
      <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {icon}
        {label}
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <span className="flex items-center gap-2 text-sm text-muted-foreground">
        {icon}
        {label}
      </span>
      <span className="text-right text-sm font-medium text-foreground">
        {value}
      </span>
    </div>
  );
}

export function AiSkillDetails() {
  const { id } = useParams<{ id: string }>();
  const skillId = Number(id);
  const navigate = useNavigate();
  const location = useLocation();

  const [pageTab, setPageTab] = useState<PageTab>(() =>
    new URLSearchParams(location.search).get("tab") === "modify"
      ? "modify"
      : "informations",
  );
  const [contentViewTab, setContentViewTab] = useState<"rendered" | "source">(
    "rendered",
  );

  const [skill, setSkill] = useState<AiSkill | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isToggling, setIsToggling] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [copied, setCopied] = useState(false);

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

  const initializeForm = useCallback(
    (target: AiSkill | null) => {
      if (!target) return;
      form.reset({
        name: target.name,
        description: target.description,
        content: target.content,
        enabled: target.enabled,
      });
    },
    [form],
  );

  const fetchSkill = useCallback(
    async (showLoader = true) => {
      if (!isValidId(skillId)) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      setNotFound(false);
      if (showLoader) setLoading(true);
      setError(null);
      try {
        const response = await getAiSkillById(skillId);
        setSkill(response.data);
      } catch (err) {
        if (isNotFoundError(err)) {
          setNotFound(true);
          return;
        }
        const message = extractApiErrorMessage(
          err,
          "Erreur lors du chargement de la compétence",
        );
        setError(message);
        toast.error("Impossible de charger la compétence", {
          description: message,
        });
      } finally {
        if (showLoader) setLoading(false);
      }
    },
    [skillId],
  );

  useEffect(() => {
    fetchSkill();
  }, [fetchSkill]);

  useEffect(() => {
    initializeForm(skill);
  }, [skill, initializeForm]);

  const handleToggleEnabled = async (nextEnabled: boolean) => {
    if (!skill || isToggling) return;
    setIsToggling(true);
    try {
      const response = await updateAiSkill(skill.id, { enabled: nextEnabled });
      setSkill(response.data);
      toast.success(
        nextEnabled ? "Compétence activée" : "Compétence désactivée",
      );
    } catch (err) {
      const message = extractApiErrorMessage(
        err,
        "Impossible de mettre à jour le statut de la compétence",
      );
      toast.error(message);
    } finally {
      setIsToggling(false);
    }
  };

  const handleSubmit = async (values: SkillFormValues) => {
    if (!skill) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      const response = await updateAiSkill(skill.id, {
        name: values.name,
        description: values.description,
        content: values.content,
        enabled: values.enabled,
      });
      setSkill(response.data);
      toast.success("Compétence mise à jour avec succès");
    } catch (err) {
      const message = extractApiErrorMessage(
        err,
        "Une erreur est survenue lors de la modification de la compétence.",
      );
      setSaveError(message);
      toast.error("Impossible de modifier la compétence", {
        description: message,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    initializeForm(skill);
    setSaveError(null);
  };

  const handleConfirmDelete = async () => {
    if (!skill) return;
    setIsDeleting(true);
    try {
      await deleteAiSkill(skill.id);
      toast.success(`Compétence « ${skill.name} » supprimée`);
      navigate("/config/ai/skills");
    } catch (err) {
      const message = extractApiErrorMessage(
        err,
        "Impossible de supprimer la compétence",
      );
      toast.error(message);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCopyContent = async () => {
    if (!skill?.content) return;
    try {
      await navigator.clipboard.writeText(skill.content);
      setCopied(true);
      toast.success("Contenu copié dans le presse-papiers");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Impossible de copier le contenu");
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-cyan-500" />
            <p className="text-sm text-muted-foreground">
              Chargement de la compétence...
            </p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (notFound) {
    return <NotFound />;
  }

  if (error || !skill) {
    return (
      <DashboardLayout>
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
          <WandSparkles className="h-12 w-12 text-muted-foreground/40" />
          <div className="text-center">
            <h2 className="mb-1 text-xl font-semibold text-foreground">
              Compétence introuvable
            </h2>
            <p className="mb-4 text-sm text-muted-foreground">
              {error ?? "Cette compétence n'existe pas ou a été supprimée."}
            </p>
            <Button
              variant="outline"
              onClick={() => navigate("/config/ai/skills")}
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Retour aux compétences
            </Button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const contentCharCount = watchedContent?.length ?? 0;

  return (
    <DashboardLayout>
      <div className="w-full pb-16">
        {/* ── Back & delete bar ───────────────────────────── */}
        <div className="mb-5 flex items-center justify-between">
          <Button
            variant="ghost"
            onClick={() => navigate("/config/ai/skills")}
            className="-ml-3 gap-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour aux compétences
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setDeleteDialogOpen(true)}
            className="gap-2 border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
            Supprimer
          </Button>
        </div>

        {/* ── AI Header ───────────────────────────────────── */}
        <AiPageHeader
          title={skill.name}
          badge={`Skill #${skill.id}`}
          badgeIcon={<WandSparkles className="h-2.5 w-2.5" />}
          meta={<AiStatusBadge active={skill.enabled} />}
          description="Consultez les métriques d'utilisation et mettez à jour les instructions Markdown de cette compétence."
          actions={
            <span className="inline-flex items-center gap-1.5 rounded-full border border-fuchsia-500/25 bg-fuchsia-500/10 px-3 py-1.5 text-xs font-semibold tabular-nums text-fuchsia-700 dark:text-fuchsia-300">
              <Activity className="h-3.5 w-3.5" />
              {skill.usageCount} utilisation
              {skill.usageCount !== 1 ? "s" : ""}
            </span>
          }
        />

        {/* ── Tabs: Informations / Modifier ───────────────── */}
        <Tabs
          value={pageTab}
          onValueChange={(value) => setPageTab(value as PageTab)}
          className="w-full"
        >
          <TabsList className="grid h-auto w-full max-w-md grid-cols-2 gap-1 rounded-xl border border-border/70 bg-muted/50 p-1">
            <TabsTrigger
              value="informations"
              className="gap-2 rounded-lg py-2 data-[state=active]:bg-background data-[state=active]:text-cyan-700 data-[state=active]:shadow-sm dark:data-[state=active]:text-cyan-300"
            >
              <IdCard className="h-4 w-4" />
              Informations
            </TabsTrigger>
            <TabsTrigger
              value="modify"
              className="gap-2 rounded-lg py-2 data-[state=active]:bg-background data-[state=active]:text-indigo-700 data-[state=active]:shadow-sm dark:data-[state=active]:text-indigo-300"
            >
              <Pencil className="h-4 w-4" />
              Modifier
            </TabsTrigger>
          </TabsList>

          {/* ── Informations tab ──────────────────────────── */}
          <TabsContent value="informations" className="mt-6">
            <div className="space-y-6">
              <section className={AI_HERO_CARD_CLASS}>
                <AiGlowBackdrop />
                <div className="relative flex flex-col gap-3 border-b border-border/60 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-indigo-500 text-white shadow-sm">
                      <WandSparkles className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="text-base font-semibold text-foreground">
                        Vue d'ensemble de la compétence
                      </h2>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Statut d'activation, métriques d'utilisation et
                        métadonnées.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 rounded-xl border border-border/70 bg-background/80 px-3.5 py-2 backdrop-blur-sm">
                    <span
                      className={cn(
                        "text-xs font-semibold",
                        skill.enabled
                          ? "text-cyan-700 dark:text-cyan-300"
                          : "text-muted-foreground",
                      )}
                    >
                      {skill.enabled ? "Activée" : "Désactivée"}
                    </span>
                    <Switch
                      checked={skill.enabled}
                      disabled={isToggling}
                      onCheckedChange={(checked) =>
                        void handleToggleEnabled(checked)
                      }
                      aria-label="Activer ou désactiver la compétence"
                      className={AI_SWITCH_CLASS}
                    />
                  </div>
                </div>

                <div className="relative space-y-6 p-6">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <VitalTile
                      icon={
                        <Hash className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-300" />
                      }
                      label="Identifiant"
                      value={`#${skill.id}`}
                      hint="Référence unique"
                    />
                    <VitalTile
                      icon={
                        <Activity className="h-3.5 w-3.5 text-fuchsia-500 dark:text-fuchsia-300" />
                      }
                      label="Utilisations"
                      value={String(skill.usageCount)}
                      hint="Nombre d'exécutions"
                    />
                    <VitalTile
                      icon={
                        <Power className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-300" />
                      }
                      label="Statut"
                      value={skill.enabled ? "Active" : "Inactive"}
                      hint="Disponibilité pour l'IA"
                    />
                    <VitalTile
                      icon={
                        <CalendarDays className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-300" />
                      }
                      label="Créée le"
                      value={formatDate(skill.createdAt)}
                      hint="Date de création"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <div className="rounded-xl border border-border/70 bg-background/80 p-5 backdrop-blur-sm">
                      <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
                        <IdCard className="h-4 w-4 text-cyan-600 dark:text-cyan-300" />
                        Métadonnées
                      </h3>
                      <div className="divide-y divide-border/60">
                        <DetailRow
                          icon={
                            <Hash className="h-3.5 w-3.5 text-muted-foreground" />
                          }
                          label="Identifiant"
                          value={`#${skill.id}`}
                        />
                        <DetailRow
                          icon={
                            <WandSparkles className="h-3.5 w-3.5 text-muted-foreground" />
                          }
                          label="Nom"
                          value={skill.name}
                        />
                        <DetailRow
                          icon={
                            <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />
                          }
                          label="Créée le"
                          value={formatDateTime(skill.createdAt)}
                        />
                        <DetailRow
                          icon={
                            <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                          }
                          label="Mise à jour le"
                          value={formatDateTime(skill.updatedAt)}
                        />
                      </div>
                    </div>

                    <div className="rounded-xl border border-border/70 bg-background/80 p-5 backdrop-blur-sm">
                      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                        <AlignLeft className="h-4 w-4 text-indigo-500 dark:text-indigo-300" />
                        Description
                      </h3>
                      <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                        {skill.description}
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Skill content card */}
              <section className={cn("overflow-hidden", AI_CARD_CLASS)}>
                <div className="relative flex flex-col gap-3 border-b border-border/60 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <AiGlowBackdrop className="opacity-50" />
                  <div className="relative flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-white shadow-sm">
                      <FileCode2 className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="text-base font-semibold text-foreground">
                        Contenu de la compétence
                      </h2>
                      <p className="text-xs tabular-nums text-muted-foreground">
                        {skill.content.length} caractère
                        {skill.content.length !== 1 ? "s" : ""}
                      </p>
                    </div>
                  </div>

                  <div className="relative flex flex-wrap items-center gap-2">
                    <Tabs
                      value={contentViewTab}
                      onValueChange={(value) =>
                        setContentViewTab(value as "rendered" | "source")
                      }
                    >
                      <TabsList className="grid h-9 w-fit grid-cols-2 rounded-lg border border-border/70 bg-background/80 p-1">
                        <TabsTrigger
                          value="rendered"
                          className="gap-1.5 px-3 py-1 text-xs data-[state=active]:bg-cyan-500/10 data-[state=active]:text-cyan-700 dark:data-[state=active]:text-cyan-300"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Rendu
                        </TabsTrigger>
                        <TabsTrigger
                          value="source"
                          className="gap-1.5 px-3 py-1 text-xs data-[state=active]:bg-indigo-500/10 data-[state=active]:text-indigo-700 dark:data-[state=active]:text-indigo-300"
                        >
                          <Code2 className="h-3.5 w-3.5" />
                          Source
                        </TabsTrigger>
                      </TabsList>
                    </Tabs>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void handleCopyContent()}
                      className="h-9 gap-1.5 border-border/70 bg-background/80"
                    >
                      {copied ? (
                        <Check className="h-3.5 w-3.5 text-cyan-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copied ? "Copié" : "Copier"}
                    </Button>
                  </div>
                </div>

                <div className="p-6">
                  {contentViewTab === "rendered" ? (
                    <MarkdownMessage content={skill.content} />
                  ) : (
                    <pre className="max-h-[560px] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-border/70 bg-muted/30 p-4 font-mono text-sm leading-relaxed text-foreground">
                      {skill.content}
                    </pre>
                  )}
                </div>
              </section>
            </div>
          </TabsContent>

          {/* ── Modify tab ────────────────────────────────── */}
          <TabsContent value="modify" className="mt-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleSubmit)}>
                <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
                  <div className="space-y-6">
                    {saveError && (
                      <StatusBanner
                        variant="danger"
                        title="Erreur de modification de la compétence"
                        description={saveError}
                      />
                    )}

                    <AiFormSection
                      step="01"
                      icon={<WandSparkles className="h-5 w-5" />}
                      title="Informations générales"
                      description="Mettez à jour le nom, la description et l'état d'activation."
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
                                  disabled={isSaving}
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
                                  placeholder="Décrivez brièvement le rôle de cette compétence..."
                                  disabled={isSaving}
                                  rows={3}
                                  className="resize-y focus-visible:border-cyan-500/40 focus-visible:ring-cyan-500/30"
                                  {...field}
                                />
                              </FormControl>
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
                                  Compétence active
                                </FormLabel>
                                <FormDescription className="text-xs">
                                  Désactivez cette option pour suspendre la
                                  compétence sans la supprimer.
                                </FormDescription>
                              </div>
                              <FormControl>
                                <Switch
                                  checked={field.value}
                                  onCheckedChange={field.onChange}
                                  disabled={isSaving}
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
                      description="Modifiez les instructions avec l'éditeur Markdown enrichi."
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
                                disabled={isSaving}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </AiFormSection>

                    <AiFormActions note="Les modifications sont appliquées immédiatement après l'enregistrement.">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleReset}
                        disabled={isSaving}
                        className="h-10 px-6"
                      >
                        Annuler
                      </Button>
                      <Button
                        type="submit"
                        disabled={isSaving}
                        className={cn(
                          "h-10 gap-2 px-6",
                          AI_PRIMARY_BUTTON_CLASS,
                        )}
                      >
                        {isSaving ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Save className="h-4 w-4" />
                        )}
                        Enregistrer les modifications
                      </Button>
                    </AiFormActions>
                  </div>

                  {/* Summary sidebar */}
                  <aside className="lg:sticky lg:top-6">
                    <AiSummaryCard>
                      <ProductSummaryRow
                        icon={
                          <WandSparkles className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-300" />
                        }
                        label="Nom"
                        value={watchedName?.trim() ?? ""}
                        placeholder="Non renseigné"
                      />
                      <ProductSummaryRow
                        icon={
                          <AlignLeft className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-300" />
                        }
                        label="Description"
                        value={watchedDescription?.trim() ?? ""}
                        placeholder="Non renseignée"
                      />
                      <ProductSummaryRow
                        icon={
                          <FileCode2 className="h-3.5 w-3.5 text-fuchsia-500 dark:text-fuchsia-300" />
                        }
                        label="Contenu"
                        value={
                          contentCharCount > 0 ? `${contentCharCount} car.` : ""
                        }
                        placeholder="Vide"
                      />
                      <ProductSummaryRow
                        icon={
                          <Activity className="h-3.5 w-3.5 text-fuchsia-500 dark:text-fuchsia-300" />
                        }
                        label="Utilisations"
                        value={String(skill.usageCount)}
                        placeholder="0"
                      />
                      <ProductSummaryRow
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
                        Pensez à vérifier le rendu de votre contenu dans le volet
                        d'aperçu avant d'enregistrer.
                      </p>
                    </div>
                  </aside>
                </div>
              </form>
            </Form>
          </TabsContent>
        </Tabs>
      </div>

      {/* Delete Confirmation Modal */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer la compétence ?</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir supprimer la compétence{" "}
              <span className="font-semibold text-foreground">
                {skill.name}
              </span>{" "}
              ? Cette action est irréversible.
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
