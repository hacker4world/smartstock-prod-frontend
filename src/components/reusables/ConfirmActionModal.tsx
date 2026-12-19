import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CheckCircle, Loader2 } from "lucide-react";
import { useState } from "react";

interface ConfirmActionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * Called when the user confirms. Return `false` (or throw) to signal that the
   * action failed: the dialog stays open and `error` can be displayed.
   */
  onConfirm: () => boolean | void | Promise<boolean | void>;
  title?: string;
  description?: string;
  confirmLabel?: string;
  error?: string | null;
}

export function ConfirmActionModal({
  open,
  onOpenChange,
  onConfirm,
  title = "Confirmer l'action",
  description = "Êtes-vous sûr de vouloir effectuer cette action ?",
  confirmLabel = "Confirmer",
  error = null,
}: ConfirmActionModalProps) {
  const [isPending, setIsPending] = useState(false);

  const handleConfirm = async () => {
    setIsPending(true);
    try {
      const result = await onConfirm();
      if (result === false) return;
      onOpenChange(false);
    } catch {
      // The caller is responsible for surfacing the error message.
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (isPending) return;
        onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader className="text-center sm:text-center flex flex-col items-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
            <CheckCircle className="h-6 w-6 text-green-600" />
          </div>
          <DialogTitle className="text-lg font-semibold">{title}</DialogTitle>
          <DialogDescription className="mt-2 text-sm text-muted-foreground text-center leading-relaxed">
            {description}
          </DialogDescription>
        </DialogHeader>

        {error && (
          <p className="text-sm text-destructive text-center leading-relaxed">
            {error}
          </p>
        )}

        <DialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-center gap-2 mt-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
            className="w-full sm:w-auto"
          >
            Annuler
          </Button>
          <Button
            variant="default"
            onClick={handleConfirm}
            disabled={isPending}
            className="w-full sm:w-auto gap-2 bg-green-600 hover:bg-green-700"
          >
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
