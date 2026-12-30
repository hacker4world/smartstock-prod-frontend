import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import {
  CheckCircle2,
  FolderKanban,
  ListChecks,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ProjectStatusBadge } from "@/lib/project-status";
import type { Project } from "@/models/Project.model";

interface SiteProjectsTabProps {
  projects: Project[];
  loading: boolean;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onCreate: () => void;
  onEdit: (project: Project) => void;
  onDelete: (project: Project) => void;
  onToggleStatus: (project: Project) => void;
  onOpenTasks: (project: Project) => void;
}

export function SiteProjectsTab({
  projects,
  loading,
  canCreate,
  canUpdate,
  canDelete,
  onCreate,
  onEdit,
  onDelete,
  onToggleStatus,
  onOpenTasks,
}: SiteProjectsTabProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-foreground">Projets</h2>
          <p className="text-xs text-muted-foreground">
            {projects.length} projet{projects.length > 1 ? "s" : ""} sur ce
            chantier
          </p>
        </div>
        {canCreate && (
          <Button onClick={onCreate} className="h-9 shrink-0 gap-2 shadow-sm">
            <Plus className="h-4 w-4" />
            Nouveau projet
          </Button>
        )}
      </div>

      {loading ? (
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border/50 bg-muted/30 hover:bg-muted/30">
                <TableHead className="h-11 pl-5 pr-4">
                  <span className="uppercase text-[11px] tracking-wider">
                    Projet
                  </span>
                </TableHead>
                <TableHead className="h-11 px-4">
                  <span className="uppercase text-[11px] tracking-wider">
                    Statut
                  </span>
                </TableHead>
                <TableHead className="h-11 px-4">
                  <span className="uppercase text-[11px] tracking-wider">
                    Créé le
                  </span>
                </TableHead>
                <TableHead className="h-11 px-4 pr-5 text-right">
                  <span className="uppercase text-[11px] tracking-wider">
                    Actions
                  </span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 4 }).map((_, i) => (
                <TableRow
                  key={`skeleton-${i}`}
                  className="border-b border-border/50 last:border-0"
                >
                  <TableCell className="py-4 pl-5 pr-4">
                    <Skeleton className="h-4 w-40" />
                  </TableCell>
                  <TableCell className="py-4 px-4">
                    <Skeleton className="h-6 w-20 rounded-full" />
                  </TableCell>
                  <TableCell className="py-4 px-4">
                    <Skeleton className="h-4 w-28" />
                  </TableCell>
                  <TableCell className="py-4 px-4 pr-5">
                    <div className="flex items-center justify-end gap-2">
                      <Skeleton className="h-8 w-24 rounded-md" />
                      <Skeleton className="h-8 w-8 rounded-md" />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card py-14 text-center shadow-sm">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <FolderKanban className="h-6 w-6" />
          </div>
          <p className="text-sm font-medium text-foreground">
            Aucun projet pour ce chantier
          </p>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
            Créez un premier projet pour pouvoir y rattacher des tâches.
          </p>
          {canCreate && (
            <Button onClick={onCreate} size="sm" className="mt-4 h-8 gap-1.5">
              <Plus className="h-3.5 w-3.5" />
              Nouveau projet
            </Button>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border/50 bg-muted/30 hover:bg-muted/30">
                  <TableHead className="h-11 pl-5 pr-4">
                    <div className="flex items-center gap-2">
                      <FolderKanban className="h-3.5 w-3.5 text-primary/70" />
                      <span className="uppercase text-[11px] tracking-wider">
                        Projet
                      </span>
                    </div>
                  </TableHead>
                  <TableHead className="h-11 px-4">
                    <span className="uppercase text-[11px] tracking-wider">
                      Statut
                    </span>
                  </TableHead>
                  <TableHead className="h-11 px-4">
                    <span className="uppercase text-[11px] tracking-wider">
                      Créé le
                    </span>
                  </TableHead>
                  <TableHead className="h-11 px-4 pr-5 text-right">
                    <span className="uppercase text-[11px] tracking-wider">
                      Actions
                    </span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {projects.map((project) => (
                  <TableRow
                    key={project.id}
                    className="border-b border-border/50 transition-colors hover:bg-muted/40 last:border-0"
                  >
                    <TableCell className="py-3.5 pl-5 pr-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <FolderKanban className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <span className="block truncate font-medium text-foreground">
                            {project.name}
                          </span>
                          {project.status === "completed" && (
                            <span className="block text-[11px] text-muted-foreground">
                              Projet terminé — aucune nouvelle tâche ne peut
                              être ajoutée.
                            </span>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="py-3.5 px-4">
                      <ProjectStatusBadge status={project.status} />
                    </TableCell>
                    <TableCell className="py-3.5 px-4 whitespace-nowrap">
                      <span className="text-sm text-muted-foreground">
                        {format(parseISO(project.createdAt), "dd MMM yyyy", {
                          locale: fr,
                        })}
                      </span>
                    </TableCell>
                    <TableCell className="py-3.5 px-4 pr-5">
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onOpenTasks(project)}
                          className="h-8 gap-1.5 text-xs"
                        >
                          <ListChecks className="h-3.5 w-3.5" />
                          Tâches
                        </Button>
                        {canUpdate && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => onEdit(project)}
                              className="h-8 gap-1.5 text-xs"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Modifier
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => onToggleStatus(project)}
                              className="h-8 gap-1.5 text-xs"
                            >
                              {project.status === "completed" ? (
                                <>
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  Réouvrir
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Marquer terminé
                                </>
                              )}
                            </Button>
                          </>
                        )}
                        {canDelete && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onDelete(project)}
                            className="h-8 gap-1.5 text-xs text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Supprimer
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="flex items-center justify-between border-t border-border/50 bg-muted/20 px-5 py-2.5">
            <p className="text-xs text-muted-foreground">
              {projects.length} projet{projects.length > 1 ? "s" : ""} affiché
              {projects.length > 1 ? "s" : ""}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
