import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import {
  Activity,
  AlignLeft,
  Eye,
  Filter,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  WandSparkles,
  X,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  AI_CARD_CLASS,
  AI_HERO_CARD_CLASS,
  AI_PRIMARY_BUTTON_CLASS,
  AI_SWITCH_CLASS,
  AiGlowBackdrop,
  AiPageHeader,
  AiStatusBadge,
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
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { AiSkill } from "@/models/AiSkill.model";
import {
  deleteAiSkill,
  getAllAiSkills,
  updateAiSkill,
} from "@/services/ai-skills.service";

type StatusFilter = "all" | "enabled" | "disabled";

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const parsed = parseISO(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return format(parsed, "dd MMMM yyyy", { locale: fr });
}

export function AiSkills() {
  const navigate = useNavigate();
  const [skills, setSkills] = useState<AiSkill[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [togglingIds, setTogglingIds] = useState<Set<number>>(new Set());

  const [skillToDelete, setSkillToDelete] = useState<AiSkill | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchSkills = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await getAllAiSkills();
      setSkills(response.data || []);
    } catch (err) {
      console.error("Erreur lors de la récupération des compétences:", err);
      setError(
        "Impossible de charger la liste des compétences pour le moment.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSkills();
  }, [fetchSkills]);

  const trimmedSearch = searchQuery.trim();
  const isFiltered = trimmedSearch.length > 0 || statusFilter !== "all";

  const filteredSkills = useMemo(() => {
    const query = trimmedSearch.toLowerCase();
    return skills.filter((skill) => {
      if (statusFilter === "enabled" && !skill.enabled) return false;
      if (statusFilter === "disabled" && skill.enabled) return false;
      if (!query) return true;
      return (
        skill.name.toLowerCase().includes(query) ||
        skill.description.toLowerCase().includes(query)
      );
    });
  }, [skills, trimmedSearch, statusFilter]);

  const enabledCount = useMemo(
    () => skills.filter((skill) => skill.enabled).length,
    [skills],
  );
  const totalUsage = useMemo(
    () => skills.reduce((sum, skill) => sum + (skill.usageCount ?? 0), 0),
    [skills],
  );

  const handleResetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
  };

  const handleToggleEnabled = async (skill: AiSkill, nextEnabled: boolean) => {
    if (togglingIds.has(skill.id)) return;
    setTogglingIds((prev) => new Set(prev).add(skill.id));
    try {
      const response = await updateAiSkill(skill.id, { enabled: nextEnabled });
      setSkills((prev) =>
        prev.map((item) => (item.id === skill.id ? response.data : item)),
      );
      toast.success(
        nextEnabled
          ? `Compétence « ${skill.name} » activée`
          : `Compétence « ${skill.name} » désactivée`,
      );
    } catch (err) {
      console.error("Erreur lors de la mise à jour du statut:", err);
      toast.error("Impossible de mettre à jour le statut de la compétence");
    } finally {
      setTogglingIds((prev) => {
        const next = new Set(prev);
        next.delete(skill.id);
        return next;
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!skillToDelete) return;
    setIsDeleting(true);
    try {
      await deleteAiSkill(skillToDelete.id);
      toast.success(`Compétence « ${skillToDelete.name} » supprimée`);
      setSkills((prev) => prev.filter((item) => item.id !== skillToDelete.id));
      setSkillToDelete(null);
    } catch (err) {
      console.error("Erreur lors de la suppression de la compétence:", err);
      toast.error("Impossible de supprimer la compétence");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="w-full pb-16">
        {/* ── Page header ─────────────────────────────────── */}
        <AiPageHeader
          title="Compétences de l'IA"
          badge="Bibliothèque de skills"
          badgeIcon={<WandSparkles className="h-2.5 w-2.5" />}
          description="Gérez les instructions et savoir-faire spécialisés que l'assistant SmartStock AI peut mobiliser."
          actions={
            <>
              <Button
                onClick={fetchSkills}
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
                onClick={() => navigate("/config/ai/skills/create")}
                className={cn("h-10 gap-2", AI_PRIMARY_BUTTON_CLASS)}
              >
                <Plus className="h-4 w-4" />
                Ajouter une compétence
              </Button>
            </>
          }
        />

        {/* ── Hero search & stats toolbar ─────────────────── */}
        <section className={cn("mb-6 p-4 sm:p-5", AI_HERO_CARD_CLASS)}>
          <AiGlowBackdrop />
          <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative w-full sm:max-w-md sm:flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cyan-600/70 dark:text-cyan-300/70" />
                <Input
                  placeholder="Rechercher par nom ou description"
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

              <div className="inline-flex w-fit items-center rounded-xl border border-border/70 bg-background/70 p-1 backdrop-blur-sm">
                {(
                  [
                    { id: "all", label: "Toutes" },
                    { id: "enabled", label: "Actives" },
                    { id: "disabled", label: "Inactives" },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setStatusFilter(option.id)}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-xs font-medium transition-all",
                      statusFilter === option.id
                        ? "bg-gradient-to-r from-cyan-500/15 to-indigo-500/15 text-cyan-700 shadow-sm ring-1 ring-inset ring-cyan-500/25 dark:text-cyan-300"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-3 py-1 text-[11px] font-semibold text-cyan-700 dark:text-cyan-300">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-500 shadow-[0_0_8px_rgba(34,211,238,0.9)]" />
                {enabledCount} active{enabledCount !== 1 ? "s" : ""}
              </span>
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-fuchsia-500/25 bg-fuchsia-500/10 px-3 py-1 text-[11px] font-semibold tabular-nums text-fuchsia-700 dark:text-fuchsia-300">
                <Activity className="h-3 w-3" />
                {totalUsage} utilisation{totalUsage !== 1 ? "s" : ""}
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
                  — {filteredSkills.length} compétence
                  {filteredSkills.length !== 1 ? "s" : ""} trouvée
                  {filteredSkills.length !== 1 ? "s" : ""}
                </span>
                {trimmedSearch && (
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
                )}
                {statusFilter !== "all" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/25 bg-background py-1 pl-2.5 pr-1 text-xs font-medium text-foreground shadow-sm">
                    <span className="text-muted-foreground">Statut :</span>
                    {statusFilter === "enabled" ? "Actives" : "Inactives"}
                    <button
                      type="button"
                      onClick={() => setStatusFilter("all")}
                      aria-label="Retirer le filtre Statut"
                      className="rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="h-8 gap-1.5 self-start text-xs text-cyan-700 hover:bg-cyan-500/10 dark:text-cyan-300 sm:self-auto"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Réinitialiser
              </Button>
            </div>
          </div>
        )}

        {/* ── Skills Table ────────────────────────────────── */}
        <div className={cn("relative overflow-hidden", AI_CARD_CLASS)}>
          {isLoading && skills.length > 0 && (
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
                      <WandSparkles className="h-4 w-4 text-cyan-600 dark:text-cyan-300" />
                      <span className="text-[11px] font-semibold uppercase tracking-wider">
                        Compétence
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
                      <Activity className="h-4 w-4 text-fuchsia-500 dark:text-fuchsia-300" />
                      <span className="text-[11px] font-semibold uppercase tracking-wider">
                        Utilisations
                      </span>
                    </div>
                  </th>
                  <th className="h-12 px-6 text-left align-middle font-medium text-muted-foreground">
                    <span className="text-[11px] font-semibold uppercase tracking-wider">
                      Statut
                    </span>
                  </th>
                  <th className="h-12 px-6 text-right align-middle font-medium text-muted-foreground">
                    <span className="text-[11px] font-semibold uppercase tracking-wider">
                      Actions
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {isLoading && skills.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-14 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <Loader2 className="h-8 w-8 animate-spin text-cyan-500" />
                        <p className="text-sm text-muted-foreground">
                          Chargement des compétences...
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : filteredSkills.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-16 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-500/25 bg-gradient-to-br from-cyan-500/15 via-indigo-500/10 to-fuchsia-500/15 text-cyan-600 dark:text-cyan-300">
                          <WandSparkles className="h-7 w-7" />
                        </div>
                        <p className="text-sm font-semibold text-foreground">
                          Aucune compétence trouvée
                        </p>
                        <p className="max-w-sm text-xs text-muted-foreground">
                          {isFiltered
                            ? "Aucune compétence ne correspond à vos critères actuels."
                            : "Aucune compétence enregistrée pour le moment. Créez-en une pour enrichir l'assistant IA."}
                        </p>
                        {isFiltered ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={handleResetFilters}
                            className="mt-1 gap-2"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Réinitialiser les filtres
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => navigate("/config/ai/skills/create")}
                            className={cn("mt-1 gap-2", AI_PRIMARY_BUTTON_CLASS)}
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Ajouter une compétence
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredSkills.map((skill) => {
                    const isToggling = togglingIds.has(skill.id);
                    return (
                      <tr
                        key={skill.id}
                        className="group transition-colors hover:bg-gradient-to-r hover:from-cyan-500/[0.04] hover:via-transparent hover:to-fuchsia-500/[0.04]"
                      >
                        <td className="px-6 py-4 align-middle">
                          <div className="flex items-center gap-3">
                            <span
                              className={cn(
                                "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-all duration-200",
                                skill.enabled
                                  ? "border-cyan-500/25 bg-gradient-to-br from-cyan-500/15 via-indigo-500/10 to-fuchsia-500/15 text-cyan-600 dark:text-cyan-300"
                                  : "border-border/60 bg-muted/40 text-muted-foreground",
                              )}
                            >
                              <WandSparkles className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-medium text-foreground">
                                {skill.name}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">
                                Skill #{skill.id}
                                {skill.createdAt
                                  ? ` · créée le ${formatDate(skill.createdAt)}`
                                  : ""}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="max-w-md px-6 py-4 align-middle">
                          <p
                            className="line-clamp-2 text-sm text-muted-foreground"
                            title={skill.description}
                          >
                            {skill.description}
                          </p>
                        </td>

                        <td className="px-6 py-4 align-middle">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-fuchsia-500/25 bg-fuchsia-500/10 px-2.5 py-0.5 text-xs font-medium tabular-nums text-fuchsia-700 dark:text-fuchsia-300">
                            <Activity className="h-3 w-3" />
                            {skill.usageCount}
                          </span>
                        </td>

                        <td className="px-6 py-4 align-middle">
                          <div className="flex items-center gap-2.5">
                            <Switch
                              checked={skill.enabled}
                              disabled={isToggling}
                              onCheckedChange={(checked) =>
                                void handleToggleEnabled(skill, checked)
                              }
                              aria-label={`${skill.enabled ? "Désactiver" : "Activer"} ${skill.name}`}
                              className={AI_SWITCH_CLASS}
                            />
                            <AiStatusBadge active={skill.enabled} />
                          </div>
                        </td>

                        <td className="px-6 py-4 text-right align-middle">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                navigate(`/config/ai/skills/${skill.id}`)
                              }
                              title="Voir les détails de la compétence"
                              className="h-8 w-8 p-0 text-muted-foreground hover:bg-cyan-500/10 hover:text-cyan-600 dark:hover:text-cyan-300"
                            >
                              <Eye className="h-4 w-4" />
                              <span className="sr-only">Voir détails</span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                navigate(
                                  `/config/ai/skills/${skill.id}?tab=modify`,
                                )
                              }
                              title="Modifier la compétence"
                              className="h-8 w-8 p-0 text-muted-foreground hover:bg-indigo-500/10 hover:text-indigo-600 dark:hover:text-indigo-300"
                            >
                              <Pencil className="h-4 w-4" />
                              <span className="sr-only">Modifier</span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setSkillToDelete(skill)}
                              title="Supprimer la compétence"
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
              {enabledCount}/{skills.length} compétence
              {skills.length !== 1 ? "s" : ""} active
              {enabledCount !== 1 ? "s" : ""} — cliquez sur une ligne d'action
              pour consulter, éditer le Markdown enrichi ou supprimer une
              compétence.
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-medium tabular-nums text-indigo-700 dark:text-indigo-300">
            <WandSparkles className="h-3 w-3" />
            {filteredSkills.length} affichée
            {filteredSkills.length !== 1 ? "s" : ""}
          </span>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <AlertDialog
        open={!!skillToDelete}
        onOpenChange={(open) => {
          if (!open) setSkillToDelete(null);
        }}
      >
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer la compétence ?</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir supprimer la compétence{" "}
              <span className="font-semibold text-foreground">
                {skillToDelete?.name}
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
