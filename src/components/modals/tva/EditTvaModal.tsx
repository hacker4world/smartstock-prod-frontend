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
import { updateTva } from "@/services/tva.service";
import { useTvaStore } from "@/store/tvaStore";
import {
  updateTvaSchema,
  UpdateTvaFormData,
} from "@/models/form-validations/tva.schema";
import type { TvaModel } from "@/models/Tva.model";
import { Loader2, Percent, Save } from "lucide-react";

interface EditTvaModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tva: TvaModel | null;
}

export function EditTvaModal({ open, onOpenChange, tva }: EditTvaModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<UpdateTvaFormData>({
    resolver: zodResolver(updateTvaSchema),
    defaultValues: { amount: 0 },
  });

  useEffect(() => {
    if (open && tva) {
      form.reset({ amount: tva.amount });
      setError(null);
    }
  }, [open, tva, form]);

  const onSubmit = async (data: UpdateTvaFormData) => {
    if (!tva) return;
    setIsLoading(true);
    setError(null);

    try {
      const response = await updateTva(tva.id, { amount: data.amount });
      useTvaStore.getState().updateTva(tva.id, response.data);
      toast("TVA mise à jour avec succès");
      onOpenChange(false);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const apiMessage = (err.response?.data as { message?: string })
          ?.message;
        setError(apiMessage || "Erreur lors de la mise à jour de la TVA");
      } else {
        setError("Erreur lors de la mise à jour de la TVA");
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
            <Percent className="h-5 w-5" />
            Modifier la TVA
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
                onClick={() => onOpenChange(false)}
                disabled={isLoading}
              >
                Annuler
              </Button>
              <Button type="submit" disabled={isLoading} className="gap-2">
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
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
