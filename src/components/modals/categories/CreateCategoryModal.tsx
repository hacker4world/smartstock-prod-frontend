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
import { FolderTree, Layers, Loader2, Plus, Tag } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

const subfamilies: IconSelectOption[] = [
  { value: "1", label: "Composants électroniques" },
  { value: "2", label: "Circuits imprimés" },
  { value: "3", label: "Pièces moteur" },
  { value: "4", label: "Vannes hydrauliques" },
  { value: "5", label: "Vérins pneumatiques" },
];

const createCategorySchema = z.object({
  name: z.string().min(1, "Le nom est requis"),
  subfamilyId: z.string().min(1, "La sous-famille est requise"),
});

type CreateCategoryFormData = z.infer<typeof createCategorySchema>;

interface CreateCategoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateCategoryModal({
  open,
  onOpenChange,
}: CreateCategoryModalProps) {
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<CreateCategoryFormData>({
    resolver: zodResolver(createCategorySchema),
    defaultValues: {
      name: "",
      subfamilyId: "",
    },
  });

  const onSubmit = async (_data: CreateCategoryFormData) => {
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
            Ajouter une catégorie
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
                      <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                      Nom de la catégorie
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Entrez le nom de la catégorie"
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
                name="subfamilyId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      <Layers className="h-3.5 w-3.5 text-muted-foreground" />
                      Sous-famille
                    </FormLabel>
                    <FormControl>
                      <CustomSelect
                        options={subfamilies}
                        value={field.value}
                        onValueChange={field.onChange}
                        placeholder="Sélectionner une sous-famille"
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
                Ajouter la catégorie
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
