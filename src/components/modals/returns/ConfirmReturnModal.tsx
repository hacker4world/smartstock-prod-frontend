// src/components/modals/returns/ConfirmReturnModal.tsx
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch"; // adjust path if needed
import { StatusBanner } from "@/components/reusables/status-banner";
import { ReturnEntity } from "@/models/return.model";
import { Loader2, Package, CheckCircle } from "lucide-react";

interface ConfirmReturnModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  returnData: ReturnEntity;
  isSubmitting: boolean;
  error: string | null;
  onSubmit: (items: { productId: number; restock: boolean }[]) => Promise<void>;
}

export function ConfirmReturnModal({
  open,
  onOpenChange,
  returnData,
  isSubmitting,
  error,
  onSubmit,
}: ConfirmReturnModalProps) {
  // State for toggles: productId -> boolean
  const [restockMap, setRestockMap] = useState<Record<number, boolean>>({});

  // Initialize toggles to false when modal opens
  useEffect(() => {
    if (open && returnData.returnItems) {
      const initial: Record<number, boolean> = {};
      returnData.returnItems.forEach((item) => {
        initial[item.product.id] = false; // default: do not restock
      });
      setRestockMap(initial);
    }
  }, [open, returnData]);

  const handleToggle = (productId: number, checked: boolean) => {
    setRestockMap((prev) => ({ ...prev, [productId]: checked }));
  };

  const handleSubmit = async () => {
    const items =
      returnData.returnItems?.map((item) => ({
        productId: item.product.id,
        restock: restockMap[item.product.id] ?? false,
      })) || [];
    await onSubmit(items);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5" />
            Confirmer le retour #{returnData.id}
          </DialogTitle>
          <DialogDescription>
            Choisissez pour chaque produit s'il doit être réintégré dans le
            stock.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <StatusBanner variant="danger" title="Erreur" description={error} />
        )}

        <div className="space-y-4 my-4">
          {returnData.returnItems?.length === 0 ? (
            <p className="text-center text-muted-foreground py-4">
              Aucun produit à confirmer.
            </p>
          ) : (
            returnData.returnItems?.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-lg border p-4"
              >
                <div className="flex-1">
                  <p className="text-sm font-medium">{item.product.name}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Quantité retournée : {item.returnedStock}
                  </p>
                  {item.reason && (
                    <p className="text-xs text-muted-foreground">
                      Raison : {item.reason}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 ml-4">
                  <Label htmlFor={`restock-${item.id}`} className="text-sm">
                    Restocker
                  </Label>
                  <Switch
                    id={`restock-${item.id}`}
                    checked={restockMap[item.product.id] ?? false}
                    onCheckedChange={(checked) =>
                      handleToggle(item.product.id, checked)
                    }
                    disabled={isSubmitting}
                  />
                </div>
              </div>
            ))
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Annuler
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="gap-2"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle className="h-4 w-4" />
            )}
            Confirmer le retour
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
