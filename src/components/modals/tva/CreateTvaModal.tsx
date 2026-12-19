import { useState } from "react";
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
import { createTva } from "@/services/tva.service";
import { useTvaStore } from "@/store/tvaStore";
import {
  createTvaSchema,
  CreateTvaFormData,
} from "@/models/form-validations/tva.schema";
import { Loader2, Percent, Plus } from "lucide-react";

interface CreateTvaModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateTvaModal({ open, onOpenChange }: CreateTvaModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<CreateTvaFormData>({
    resolver: zodResolver(createTvaSchema),
    defaultValues: {
      amount: 0,
    },
  });

  const reset = () => {
    form.reset({ amount: 0 });
    setError(null);
  };

  const onSubmit = async (data: CreateTvaFormData) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await createTva({ amount: data.amount });
      useTvaStore.getState().addTva(response.data);
      toast("TVA ajoutée avec succès");
      form.reset({ amount: 0 });
      onOpenChange(false);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const apiMessage = (err.response?.data as { message?: string })
          ?.message;
        setError(apiMessage || "Erreur lors de la création de la TVA");
      } else {
        setError("Erreur lors de la création de la TVA");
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
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Plus className="h-5 w-5" />
            Ajouter une TVA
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
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <Percent className="h-3.5 w-3.5 text-muted-foreground" />
                    Taux de TVA (%)
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.01"
                      min={0}
                      max={100}
                      placeholder="Ex: 19"
                      disabled={isLoading}
                      name={field.name}
                      ref={field.ref}
                      onBlur={field.onBlur}
                      value={field.value}
                      onChange={(e) =>
                        field.onChange(
                          e.target.value === ""
                            ? undefined
                            : Number(e.target.value),
                        )
                      }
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
                onClick={() => {
                  reset();
                  onOpenChange(false);
                }}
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
                Ajouter la TVA
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
