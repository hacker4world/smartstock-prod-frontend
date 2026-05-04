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
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus, Warehouse } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

const createWarehouseSchema = z.object({
  name: z.string().min(1, "Le nom est requis"),
});

type CreateWarehouseFormData = z.infer<typeof createWarehouseSchema>;

interface CreateWarehouseModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateWarehouseModal({
  open,
  onOpenChange,
}: CreateWarehouseModalProps) {
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<CreateWarehouseFormData>({
    resolver: zodResolver(createWarehouseSchema),
    defaultValues: {
      name: "",
    },
  });

  const onSubmit = async (_data: CreateWarehouseFormData) => {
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
            Ajouter un dépôt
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
                      <Warehouse className="h-3.5 w-3.5 text-muted-foreground" />
                      Nom du dépôt
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Entrez le nom du dépôt"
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
                Ajouter le dépôt
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
