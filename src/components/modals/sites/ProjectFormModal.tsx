import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBanner } from "@/components/reusables/status-banner";
import { createProject, updateProject } from "@/services/project.service";
import type { Project, ProjectStatus } from "@/models/Project.model";
import { PROJECT_STATUS_LABELS } from "@/lib/project-status";
import { FolderKanban, Loader2 } from "lucide-react";

interface ProjectFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  constructionSiteId: number;
  /** When provided the modal edits the project, otherwise it creates one. */
  project?: Project | null;
  onSuccess?: () => void;
}

export function ProjectFormModal({
  open,
  onOpenChange,
  constructionSiteId,
  project = null,
  onSuccess,
}: ProjectFormModalProps) {
  const isEdit = project !== null;
  const [name, setName] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("in_progress");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(project?.name ?? "");
    setStatus(project?.status ?? "in_progress");
    setError(null);
  }, [open, project]);

  const reset = () => {
    setName("");
    setStatus("in_progress");
    setError(null);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Le nom du projet est requis");
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      if (isEdit && project) {
        await updateProject(project.id, { name: trimmed, status });
        toast("Projet mis à jour avec succès");
      } else {
        await createProject({
          name: trimmed,
          status,
          constructionSiteId,
        });
        toast("Projet créé avec succès");
      }
      reset();
      onSuccess?.();
      onOpenChange(false);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const apiMessage = (err.response?.data as { message?: string })
          ?.message;
        setError(
          apiMessage ||
            (isEdit
              ? "Erreur lors de la mise à jour du projet"
              : "Erreur lors de la création du projet"),
        );
      } else {
        setError(
          isEdit
            ? "Erreur lors de la mise à jour du projet"
            : "Erreur lors de la création du projet",
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(newOpen) => {
        if (!newOpen) reset();
        onOpenChange(newOpen);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <FolderKanban className="h-5 w-5" />
            {isEdit ? "Modifier le projet" : "Nouveau projet"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <StatusBanner variant="danger" title="Erreur" description={error} />
          )}

          <div className="space-y-2">
            <Label htmlFor="project-name">Nom du projet</Label>
            <Input
              id="project-name"
              placeholder="Ex : Gros œuvre"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isLoading}
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <Label>Statut</Label>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(PROJECT_STATUS_LABELS) as ProjectStatus[]).map(
                (value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setStatus(value)}
                    disabled={isLoading}
                    className={
                      status === value
                        ? "rounded-lg border border-primary bg-primary/10 px-3 py-2 text-sm font-medium text-primary"
                        : "rounded-lg border border-border bg-background px-3 py-2 text-sm text-muted-foreground hover:bg-muted/60"
                    }
                  >
                    {PROJECT_STATUS_LABELS[value]}
                  </button>
                ),
              )}
            </div>
            {status === "completed" && (
              <p className="text-xs text-muted-foreground">
                Un projet terminé ne peut plus recevoir de nouvelles tâches.
              </p>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                reset();
                onOpenChange(false);
              }}
              disabled={isLoading}
            >
              Annuler
            </Button>
            <Button type="submit" disabled={isLoading} className="gap-2">
              {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEdit ? "Enregistrer" : "Créer le projet"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
