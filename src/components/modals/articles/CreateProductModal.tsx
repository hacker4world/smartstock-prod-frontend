// /src/components/modals/articles/CreateProductModal.tsx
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
import { Loader2, Plus, Package, Building2, Ruler, Tag } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

const warehouses: IconSelectOption[] = [
  { value: "1", label: "Entrepôt Principal" },
  { value: "2", label: "Entrepôt Secondaire" },
];

const units: IconSelectOption[] = [
  { value: "1", label: "Pièce" },
  { value: "2", label: "Kg" },
  { value: "3", label: "Litre" },
  { value: "4", label: "Mètre" },
];

const categories: IconSelectOption[] = [
  { value: "1", label: "Résistances" },
  { value: "2", label: "Condensateurs" },
  { value: "3", label: "PCB simples" },
  { value: "4", label: "Pistons" },
  { value: "5", label: "Vannes de régulation" },
];

const createProductSchema = z.object({
  name: z.string().min(1, "Le nom est requis"),
  currentStock: z.string().min(1, "Le stock actuel est requis"),
  averagePrice: z.string().min(1, "Le prix moyen est requis"),
  warehouseId: z.string().min(1, "Le dépôt est requis"),
  unitId: z.string().min(1, "L'unité est requise"),
  categoryId: z.string().min(1, "La catégorie est requise"),
});

type CreateProductFormData = z.infer<typeof createProductSchema>;

interface CreateProductModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateProductModal({
  open,
  onOpenChange,
}: CreateProductModalProps) {
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<CreateProductFormData>({
    resolver: zodResolver(createProductSchema),
    defaultValues: {
      name: "",
      currentStock: "",
      averagePrice: "",
      warehouseId: "",
      unitId: "",
      categoryId: "",
    },
  });

  const onSubmit = async (_data: CreateProductFormData) => {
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
            Ajouter un produit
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
                      <Package className="h-3.5 w-3.5 text-muted-foreground" />
                      Nom du produit
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Entrez le nom du produit"
                        disabled={isLoading}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="currentStock"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        <Package className="h-3.5 w-3.5 text-muted-foreground" />
                        Stock actuel
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="0"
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
                  name="averagePrice"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                        Prix moyen
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          disabled={isLoading}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="warehouseId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                      Dépôt
                    </FormLabel>
                    <FormControl>
                      <CustomSelect
                        options={warehouses}
                        value={field.value}
                        onValueChange={field.onChange}
                        placeholder="Sélectionner un dépôt"
                        searchable
                        disabled={isLoading}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="unitId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        <Ruler className="h-3.5 w-3.5 text-muted-foreground" />
                        Unité
                      </FormLabel>
                      <FormControl>
                        <CustomSelect
                          options={units}
                          value={field.value}
                          onValueChange={field.onChange}
                          placeholder="Sélectionner une unité"
                          searchable
                          disabled={isLoading}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="categoryId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                        Catégorie
                      </FormLabel>
                      <FormControl>
                        <CustomSelect
                          options={categories}
                          value={field.value}
                          onValueChange={field.onChange}
                          placeholder="Sélectionner une catégorie"
                          searchable
                          disabled={isLoading}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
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
                Ajouter le produit
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
