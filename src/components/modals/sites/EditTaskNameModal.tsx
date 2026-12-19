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
import { StatusBanner } from "@/components/reusables/status-banner";
import { updateTask } from "@/services/construction-site.service";
import {
  updateTaskNameSchema,
  UpdateTaskNameFormData,
} from "@/models/form-validations/task.schema";
import type { Task } from "@/models/Task.model";
import { ClipboardList, Loader2, Pencil } from "lucide-react";

interface EditTaskNameModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: Task | null;
  onSuccess?: (task: Task) => void;
}

export function EditTaskNameModal({
  open,
  onOpenChange,
  task,
  onSuccess,
}: EditTaskNameModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<UpdateTaskNameFormData>({
    resolver: zodResolver(updateTaskNameSchema),
    defaultValues: { name: "" },
  });

  useEffect(() => {
    if (open && task) {
      form.reset({ name: task.name });
      setError(null);
    }
  }, [open, task, form]);

  const onSubmit = async (data: UpdateTaskNameFormData) => {
    if (!task) return;
    setIsLoading(true);
    setError(null);

    try {
      const response = await updateTask(task.id, { name: data.name.trim() });
      toast("Tâche mise à jour avec succès");
      onSuccess?.(response.data);
      onOpenChange(false);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const apiMessage = (err.response?.data as { message?: string })
          ?.message;
        setError(apiMessage || "Erreur lors de la mise à jour de la tâche");
      } else {
        setError("Erreur lors de la mise à jour de la tâche");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(newOpen) => {
        if (!newOpen) setError(null);
        onOpenChange(newOpen);
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Pencil className="h-5 w-5" />
            Modifier le nom de la tâche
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

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isLoading}
              >
                Annuler
              </Button>
              <Button type="submit" disabled={isLoading} className="gap-2">
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Pencil className="h-4 w-4" />
                )}
                Enregistrer
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
