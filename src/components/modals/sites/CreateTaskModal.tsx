import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { StatusBanner } from "@/components/reusables/status-banner";
import { createTask } from "@/services/construction-site.service";
import { getProjectOptionsByConstructionSite } from "@/services/project.service";
import {
  createTaskSchema,
  CreateTaskFormData,
} from "@/models/form-validations/task.schema";
import type { ProjectOption } from "@/models/Project.model";
import type { Task } from "@/models/Task.model";
import {
  Calendar,
  ClipboardList,
  FolderKanban,
  Loader2,
  Plus,
} from "lucide-react";

interface CreateTaskModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  constructionSiteId: number;
  defaultProjectId?: number | null;
  onSuccess?: (task?: Task) => void;
}

export function CreateTaskModal({
  open,
  onOpenChange,
  constructionSiteId,
  defaultProjectId = null,
  onSuccess,
}: CreateTaskModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [projectOptions, setProjectOptions] = useState<ProjectOption[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [projectsError, setProjectsError] = useState<string | null>(null);

  const form = useForm<CreateTaskFormData>({
    resolver: zodResolver(createTaskSchema),
    defaultValues: {
      name: "",
      description: "",
      startDate: "",
      deadline: "",
      projectId: undefined,
    },
  });

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    const loadProjectOptions = async () => {
      setProjectsLoading(true);
      setProjectsError(null);
      try {
        const response =
          await getProjectOptionsByConstructionSite(constructionSiteId);
        if (cancelled) return;

        const options = response.data;
        setProjectOptions(options);

        const preferred = options.find((option) => option.id === defaultProjectId);
        const singleOption = options.length === 1 ? options[0] : undefined;
        const selectedId = preferred?.id ?? singleOption?.id;
        if (selectedId !== undefined) {
          form.setValue("projectId", selectedId);
        }
      } catch (err: unknown) {
        if (cancelled) return;
        setProjectOptions([]);
        if (axios.isAxiosError(err)) {
          const apiMessage = (err.response?.data as { message?: string })
            ?.message;
          setProjectsError(
            apiMessage || "Erreur lors du chargement des projets",
          );
        } else {
          setProjectsError("Erreur lors du chargement des projets");
        }
      } finally {
        if (!cancelled) setProjectsLoading(false);
      }
    };

    loadProjectOptions();

    return () => {
      cancelled = true;
    };
  }, [open, constructionSiteId, defaultProjectId, form]);

  const onSubmit = async (data: CreateTaskFormData) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await createTask({
        name: data.name,
        description: data.description || undefined,
        startDate: data.startDate,
        deadline: data.deadline,
        projectId: data.projectId,
      });
      toast("Tâche créée avec succès");
      form.reset();
      onSuccess?.(response.data);
      onOpenChange(false);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const apiMessage = (err.response?.data as { message?: string })
          ?.message;
        setError(apiMessage || "Erreur lors de la création de la tâche");
      } else {
        setError("Erreur lors de la création de la tâche");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const reset = () => {
    form.reset();
    setError(null);
    setProjectsError(null);
    setProjectOptions([]);
  };

  const hasNoProjects =
    !projectsLoading && !projectsError && projectOptions.length === 0;

  return (
    <Dialog
      open={open}
      onOpenChange={(newOpen) => {
        if (!newOpen) reset();
        onOpenChange(newOpen);
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Plus className="h-5 w-5" />
            Ajouter une tâche
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {error && (
              <StatusBanner
                variant="danger"
                title="Erreur"
                description={error}
              />
            )}

            {projectsError && (
              <StatusBanner
                variant="danger"
                title="Erreur"
                description={projectsError}
              />
            )}

            <div className="space-y-4">
              <FormField
                control={form.control}
                name="projectId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      <FolderKanban className="h-3.5 w-3.5 text-muted-foreground" />
                      Projet
                    </FormLabel>
                    <Select
                      value={field.value ? String(field.value) : undefined}
                      onValueChange={(value) => field.onChange(Number(value))}
                      disabled={
                        isLoading ||
                        projectsLoading ||
                        projectOptions.length === 0
                      }
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue
                            placeholder={
                              projectsLoading
                                ? "Chargement des projets..."
                                : "Sélectionner un projet"
                            }
                          />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {projectOptions.map((project) => (
                          <SelectItem
                            key={project.id}
                            value={String(project.id)}
                          >
                            {project.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {hasNoProjects && (
                      <p className="text-xs text-muted-foreground">
                        Aucun projet en cours sur ce chantier. Créez ou
                        rouvrez un projet pour pouvoir ajouter une tâche.
                      </p>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      <ClipboardList className="h-3.5 w-3.5 text-muted-foreground" />
                      Nom de la tâche
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Entrez le nom de la tâche"
                        disabled={isLoading}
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
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Entrez une description (optionnel)"
                        rows={3}
                        disabled={isLoading}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="startDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                      Date de début
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="date"
                        disabled={isLoading}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="deadline"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                      Date limite
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="date"
                        min={new Date().toISOString().slice(0, 10)}
                        disabled={isLoading}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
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
              <Button
                type="submit"
                disabled={
                  isLoading || projectsLoading || projectOptions.length === 0
                }
                className="gap-2"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                Ajouter la tâche
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
