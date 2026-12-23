import { useEffect, useState } from "react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  RefreshCw,
  WandSparkles,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { PasswordResetRequest } from "@/models/PasswordResetRequest.model";
import { getPasswordResetRequestExpiry } from "@/models/PasswordResetRequest.model";

interface ConfirmPasswordResetModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  request: PasswordResetRequest | null;
  error?: string | null;
  onConfirm: (newPassword: string) => Promise<boolean>;
}

const PASSWORD_LENGTH = 14;
const CHARACTER_SETS = [
  "ABCDEFGHJKLMNPQRSTUVWXYZ",
  "abcdefghijkmnopqrstuvwxyz",
  "23456789",
  "!@#$%&*?",
];

function randomIndex(max: number): number {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const values = new Uint32Array(1);
    crypto.getRandomValues(values);
    return values[0] % max;
  }
  return Math.floor(Math.random() * max);
}

function shufflePassword(chars: string[]): string[] {
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars;
}

export function generateStrongPassword(length = PASSWORD_LENGTH): string {
  const allCharacters = CHARACTER_SETS.join("");
  const chars: string[] = CHARACTER_SETS.map(
    (set) => set[randomIndex(set.length)],
  );

  while (chars.length < length) {
    chars.push(allCharacters[randomIndex(allCharacters.length)]);
  }

  return shufflePassword(chars).join("");
}

export function ConfirmPasswordResetModal({
  open,
  onOpenChange,
  request,
  error = null,
  onConfirm,
}: ConfirmPasswordResetModalProps) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(true);
  const [isPending, setIsPending] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPassword(generateStrongPassword());
    setShowPassword(true);
    setLocalError(null);
    setCopied(false);
  }, [open, request?.id]);

  const handleGenerate = () => {
    setPassword(generateStrongPassword());
    setLocalError(null);
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      toast.success("Mot de passe copié dans le presse-papiers");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Impossible de copier le mot de passe");
    }
  };

  const handleSubmit = async () => {
    if (password.length < 8) {
      setLocalError("Le mot de passe doit contenir au moins 8 caractères");
      return;
    }

    setIsPending(true);
    setLocalError(null);
    try {
      const success = await onConfirm(password);
      if (success) onOpenChange(false);
    } finally {
      setIsPending(false);
    }
  };

  const displayError = localError ?? error;
  const accountName = request?.account
    ? `${request.account.firstname} ${request.account.lastname}`
    : "";

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (isPending) return;
        onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/20">
            <KeyRound className="h-6 w-6" />
          </div>
          <DialogTitle>Accepter la demande de réinitialisation</DialogTitle>
          <DialogDescription className="leading-relaxed">
            Définissez le nouveau mot de passe pour{" "}
            <span className="font-semibold text-foreground">
              {accountName || "ce compte"}
            </span>
            {request?.account?.username && (
              <>
                {" "}
                (
                <span className="font-mono text-foreground">
                  {request.account.username}
                </span>
                )
              </>
            )}
            .
          </DialogDescription>
        </DialogHeader>

        {request && (
          <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
            Cette demande expire le{" "}
            <span className="font-semibold">
              {format(
                getPasswordResetRequestExpiry(request),
                "dd MMMM yyyy 'à' HH:mm",
                { locale: fr },
              )}
            </span>
            .
          </p>
        )}

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label
              htmlFor="new-password"
              className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              Nouveau mot de passe
            </Label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleGenerate}
              disabled={isPending}
              className="h-7 gap-1.5 px-2 text-xs text-primary"
            >
              <WandSparkles className="h-3.5 w-3.5" />
              Générer automatiquement
            </Button>
          </div>
          <div className="relative">
            <Input
              id="new-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setLocalError(null);
                setCopied(false);
              }}
              disabled={isPending}
              placeholder="Saisissez ou générez un mot de passe"
              className="h-12 rounded-xl border-border/80 bg-background pr-24 font-mono text-sm"
            />
            <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={
                  showPassword
                    ? "Masquer le mot de passe"
                    : "Afficher le mot de passe"
                }
                disabled={isPending}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={handleCopy}
                aria-label="Copier le mot de passe"
                disabled={isPending || !password}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-emerald-500" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Un mot de passe est généré automatiquement. Vous pouvez le conserver
            ou le remplacer par un mot de passe manuel (8 caractères minimum).
          </p>
        </div>

        {displayError && (
          <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {displayError}
          </p>
        )}

        <DialogFooter className="mt-2 gap-2 sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            Annuler
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isPending}
            className="gap-2 bg-emerald-600 hover:bg-emerald-700"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            Confirmer et modifier
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
