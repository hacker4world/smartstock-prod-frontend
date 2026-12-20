import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  LogIn,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { isAxiosError } from "axios";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBanner } from "@/components/reusables/status-banner";
import { AuthLayout, AuthTrustNote } from "@/components/auth/AuthLayout";
import { login } from "@/services/account.service";
import { useAuthStore } from "@/store/authStore";
import { useNotificationStore } from "@/store/notificationStore";

export const Login = () => {
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);
  const resetNotifications = useNotificationStore((state) => state.reset);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const response = await login({ username, password });
      const { account, token } = response.data;

      setAuth(account, token);
      // Force a fresh unseen fetch for this session, even when the same
      // account logs back in without a full page reload.
      resetNotifications();
      toast.success(response.message || "Connexion réussie");
      navigate("/");
    } catch (err: unknown) {
      console.log(err);

      if (isAxiosError(err)) {
        if (err.response?.data?.message) {
          setError(err.response.data.message);
        } else if (!err.response) {
          setError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        } else {
          setError("Erreur lors de la connexion. Veuillez réessayer.");
        }
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Erreur lors de la connexion. Veuillez réessayer.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout mode="login">
      <div className="overflow-hidden rounded-3xl border border-border/70 bg-card/85 p-6 shadow-[0_24px_70px_-32px_hsl(220_50%_3%/0.45)] backdrop-blur-xl sm:p-8">
        {/* Form header */}
        <div className="mb-7">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-primary">
            <LockKeyhole className="h-3 w-3" />
            Espace sécurisé
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground">
            Connexion
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            Connectez-vous à votre espace SmartStock pour retrouver vos dépôts,
            vos chantiers et vos mouvements.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <StatusBanner
              variant="danger"
              title="Erreur de connexion"
              description={error}
            />
          )}

          <div className="space-y-2">
            <Label
              htmlFor="username"
              className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              Nom d'utilisateur
            </Label>
            <div className="relative">
              <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="username"
                type="text"
                placeholder="Votre nom d'utilisateur"
                required
                disabled={isLoading}
                className="h-12 rounded-xl border-border/80 bg-background pl-10 shadow-sm transition-shadow focus-visible:ring-2"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label
                htmlFor="password"
                className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
              >
                Mot de passe
              </Label>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-primary underline-offset-4 transition-colors hover:text-primary/80 hover:underline"
              >
                Mot de passe oublié ?
              </Link>
            </div>
            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Votre mot de passe"
                required
                disabled={isLoading}
                className="h-12 rounded-xl border-border/80 bg-background pl-10 pr-11 shadow-sm transition-shadow focus-visible:ring-2"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={
                  showPassword
                    ? "Masquer le mot de passe"
                    : "Afficher le mot de passe"
                }
                className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                tabIndex={-1}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            className="h-12 w-full gap-2 rounded-xl text-sm font-semibold shadow-lg shadow-primary/20 transition-all hover:shadow-xl hover:shadow-primary/25"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Connexion en cours...
              </>
            ) : (
              <>
                <LogIn className="h-4 w-4" />
                Se connecter
              </>
            )}
          </Button>

          <AuthTrustNote />
        </form>

        <div className="mt-7 border-t border-border/70 pt-5">
          <p className="text-center text-sm text-muted-foreground">
            Vous n'avez pas de compte ?{" "}
            <Link
              to="/signup"
              className="font-semibold text-primary underline-offset-4 transition-colors hover:text-primary/80 hover:underline"
            >
              Créer un compte
            </Link>
          </p>
        </div>
      </div>
    </AuthLayout>
  );
};
