import { useState } from "react";
import { Link } from "react-router-dom";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import {
  ArrowLeft,
  KeyRound,
  Loader2,
  MailCheck,
  RotateCcw,
  Send,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBanner } from "@/components/reusables/status-banner";
import { AuthLayout, AuthTrustNote } from "@/components/auth/AuthLayout";
import { createPasswordResetRequest } from "@/services/password-reset.service";

export const ForgotPassword = () => {
  const [username, setUsername] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || isLoading) return;

    setError(null);
    setIsLoading(true);

    try {
      const response = await createPasswordResetRequest({
        username: username.trim(),
      });
      toast.success(
        response.message || "Votre demande de réinitialisation a été envoyée",
      );
      setIsSubmitted(true);
    } catch (err: unknown) {
      if (isAxiosError(err)) {
        const message = err.response?.data?.message;
        if (Array.isArray(message)) {
          setError(message.join(", "));
        } else if (typeof message === "string" && message.length > 0) {
          setError(message);
        } else if (!err.response) {
          setError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        } else {
          setError("Erreur lors de l'envoi de la demande. Veuillez réessayer.");
        }
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Erreur lors de l'envoi de la demande. Veuillez réessayer.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setIsSubmitted(false);
    setError(null);
  };

  return (
    <AuthLayout mode="reset">
      <div className="overflow-hidden rounded-3xl border border-border/70 bg-card/85 p-6 shadow-[0_24px_70px_-32px_hsl(220_50%_3%/0.45)] backdrop-blur-xl sm:p-8">
        {isSubmitted ? (
          <>
            <div className="flex flex-col items-center text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-primary">
                <KeyRound className="h-3 w-3" />
                Réinitialisation
              </span>
              <div className="mt-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
                <MailCheck className="h-8 w-8" />
              </div>
              <h1 className="mt-5 text-2xl font-bold tracking-tight text-foreground">
                Demande envoyée
              </h1>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
                Votre demande de réinitialisation pour le compte{" "}
                <span className="font-semibold text-foreground">
                  « {username.trim()} »
                </span>{" "}
                a bien été enregistrée. Un administrateur va la vérifier et
                définir votre nouveau mot de passe.
              </p>
            </div>

            <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <p className="text-xs leading-relaxed text-foreground/80">
                Pour votre sécurité, cette demande est valable 15 minutes et
                une nouvelle demande ne peut être envoyée qu'après 30 minutes.
              </p>
            </div>

            <div className="mt-6 space-y-3">
              <Button
                asChild
                className="h-12 w-full gap-2 rounded-xl text-sm font-semibold shadow-lg shadow-primary/20 transition-all hover:shadow-xl hover:shadow-primary/25"
              >
                <Link to="/login">
                  <ArrowLeft className="h-4 w-4" />
                  Retour à la connexion
                </Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleReset}
                className="h-11 w-full gap-2 rounded-xl border-border/80 text-sm"
              >
                <RotateCcw className="h-4 w-4" />
                Utiliser un autre nom d'utilisateur
              </Button>
            </div>
          </>
        ) : (
          <>
            {/* Form header */}
            <div className="mb-7">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-primary">
                <KeyRound className="h-3 w-3" />
                Accès au compte
              </span>
              <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground">
                Mot de passe oublié ?
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                Saisissez votre nom d'utilisateur et nous vous enverrons les
                instructions nécessaires pour réinitialiser votre mot de passe.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <StatusBanner
                  variant="danger"
                  title="Erreur"
                  description={error}
                />
              )}

              <div className="space-y-2">
                <Label
                  htmlFor="reset-username"
                  className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                >
                  Nom d'utilisateur
                </Label>
                <div className="relative">
                  <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="reset-username"
                    type="text"
                    placeholder="Votre nom d'utilisateur"
                    required
                    disabled={isLoading}
                    className="h-12 rounded-xl border-border/80 bg-background pl-10 shadow-sm transition-shadow focus-visible:ring-2"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  C'est le nom que vous utilisez pour vous connecter à
                  SmartStock.
                </p>
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                className="h-12 w-full gap-2 rounded-xl text-sm font-semibold shadow-lg shadow-primary/20 transition-all hover:shadow-xl hover:shadow-primary/25"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Envoi en cours...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Envoyer la demande
                  </>
                )}
              </Button>

              <AuthTrustNote />
            </form>

            <div className="mt-7 border-t border-border/70 pt-5">
              <p className="text-center text-sm text-muted-foreground">
                Vous vous souvenez de votre mot de passe ?{" "}
                <Link
                  to="/login"
                  className="font-semibold text-primary underline-offset-4 transition-colors hover:text-primary/80 hover:underline"
                >
                  Se connecter
                </Link>
              </p>
            </div>
          </>
        )}
      </div>
    </AuthLayout>
  );
};
