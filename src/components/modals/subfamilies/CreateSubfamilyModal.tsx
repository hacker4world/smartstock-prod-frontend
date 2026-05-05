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
  CustomSelect,
  IconSelectOption,
} from "@/components/reusables/CustomSelect";
import { zodResolver } from "@hookform/resolvers/zod";
import { FolderTree, Layers, Loader2, Plus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

const families: IconSelectOption[] = [
  { value: "1", label: "Électronique" },
  { value: "2", label: "Mécanique" },
  { value: "3", label: "Hydraulique" },
  { value: "4", label: "Pneumatique" },
];

const createSubfamilySchema = z.object({
  name: z.string().min(1, "Le nom est requis"),
  familyId: z.string().min(1, "La famille est requise"),
});

type CreateSubfamilyFormData = z.infer<typeof createSubfamilySchema>;

interface CreateSubfamilyModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateSubfamilyModal({
  open,
  onOpenChange,
}: CreateSubfamilyModalProps) {
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<CreateSubfamilyFormData>({
    resolver: zodResolver(createSubfamilySchema),
    defaultValues: {
      name: "",
      familyId: "",
    },
  });

  const onSubmit = async (_data: CreateSubfamilyFormData) => {
    setIsLoading(true);
    // API call will be added later
    setTimeout(() => {
      setIsLoading(false);
      onOpenChange(false);
      form.reset();
    }, 500);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Plus className="h-5 w-5" />
            Ajouter une sous-famille
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      <FolderTree className="h-3.5 w-3.5 text-muted-foreground" />
                      Nom de la sous-famille
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Entrez le nom de la sous-famille"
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
                name="familyId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      <Layers className="h-3.5 w-3.5 text-muted-foreground" />
                      Famille
                    </FormLabel>
                    <FormControl>
                      <CustomSelect
                        options={families}
                        value={field.value}
                        onValueChange={field.onChange}
                        placeholder="Sélectionner une famille"
                        searchable
                        disabled={isLoading}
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
                onClick={() => onOpenChange(false)}
                disabled={isLoading}
              >
                Annuler
              </Button>
              <Button type="submit" disabled={isLoading} className="gap-2">
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                Ajouter la sous-famille
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
