import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AtSign,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  UserPlus,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { isAxiosError } from "axios";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBanner } from "@/components/reusables/status-banner";
import { AuthLayout, AuthTrustNote } from "@/components/auth/AuthLayout";
import { createAccount } from "@/services/account.service";
import { AccountRole } from "@/models/Account.model";
import {
  createAccountSchema,
  CreateAccountFormData,
} from "@/models/form-validations/account.schema";

export const Signup = () => {
  const navigate = useNavigate();

  const [firstname, setFirstname] = useState("");
  const [lastname, setLastname] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<AccountRole | "">("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Client-side validation via Zod
    const formData: CreateAccountFormData = {
      firstname,
      lastname,
      username,
      password,
    };

    const validation = createAccountSchema.safeParse(formData);
    if (!validation.success) {
      const firstIssue = validation.error.issues[0];
      setError(firstIssue.message);
      return;
    }

    setIsLoading(true);

    try {
      const response = await createAccount(validation.data as any);

      toast.success(response.message || "Compte créé avec succès");
      navigate("/login");
    } catch (err: unknown) {
      if (isAxiosError(err)) {
        if (err.response?.data?.message) {
          setError(err.response.data.message);
        } else if (!err.response) {
          setError(
            "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.",
          );
        } else {
          setError("Erreur lors de la création du compte. Veuillez réessayer.");
        }
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Erreur lors de la création du compte. Veuillez réessayer.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout mode="signup">
      <div className="overflow-hidden rounded-3xl border border-border/70 bg-card/85 p-6 shadow-[0_24px_70px_-32px_hsl(220_50%_3%/0.45)] backdrop-blur-xl sm:p-8">
        {/* Form header */}
        <div className="mb-7">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-primary">
            <UserPlus className="h-3 w-3" />
            Nouveau compte
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground">
            Créer un compte
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            Rejoignez SmartStock et centralisez la gestion de vos produits, de
            vos dépôts et de vos mouvements.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <StatusBanner
              variant="danger"
              title="Erreur d'inscription"
              description={error}
            />
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label
                htmlFor="firstname"
                className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
              >
                Prénom
              </Label>
              <div className="relative">
                <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="firstname"
                  type="text"
                  placeholder="Jean"
                  required
                  disabled={isLoading}
                  className="h-12 rounded-xl border-border/80 bg-background pl-10 shadow-sm transition-shadow focus-visible:ring-2"
                  value={firstname}
                  onChange={(e) => setFirstname(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="lastname"
                className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
              >
                Nom
              </Label>
              <div className="relative">
                <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="lastname"
                  type="text"
                  placeholder="Dupont"
                  required
                  disabled={isLoading}
                  className="h-12 rounded-xl border-border/80 bg-background pl-10 shadow-sm transition-shadow focus-visible:ring-2"
                  value={lastname}
                  onChange={(e) => setLastname(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label
              htmlFor="username"
              className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              Nom d'utilisateur
            </Label>
            <div className="relative">
              <AtSign className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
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
            <Label
              htmlFor="password"
              className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              Mot de passe
            </Label>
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
                Création en cours...
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" />
                Créer un compte
              </>
            )}
          </Button>

          <AuthTrustNote />
        </form>

        <div className="mt-7 border-t border-border/70 pt-5">
          <p className="text-center text-sm text-muted-foreground">
            Vous avez déjà un compte ?{" "}
            <Link
              to="/login"
              className="font-semibold text-primary underline-offset-4 transition-colors hover:text-primary/80 hover:underline"
            >
              Se connecter
            </Link>
          </p>
        </div>
      </div>
    </AuthLayout>
  );
};
