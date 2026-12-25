import { ReactNode } from "react";
import {
  ArrowUpRight,
  Boxes,
  CheckCircle2,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Warehouse,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import logo from "@/assets/logo.jpg";

type AuthMode = "login" | "signup" | "reset";

interface AuthLayoutProps {
  mode: AuthMode;
  children: ReactNode;
}

const features = [
  {
    icon: Warehouse,
    label: "Suivi temps réel des entrées, sorties et retours",
  },
  {
    icon: Boxes,
    label: "Gestion multi-dépôts, chantiers et demandes d'articles",
  },
  {
    icon: ShieldCheck,
    label: "Rôles et permissions granulaires pour chaque équipe",
  },
];

const stockBars = [38, 62, 48, 78, 56, 88, 70];

export function AuthLayout({ mode, children }: AuthLayoutProps) {
  const eyebrow =
    mode === "login"
      ? "Votre stock, en temps réel"
      : mode === "signup"
        ? "Rejoignez la plateforme"
        : "Récupérez votre accès";

  const heroDescription =
    mode === "login"
      ? "Retrouvez vos dépôts, vos chantiers et vos mouvements de stock dans un espace unique, clair et sécurisé."
      : mode === "signup"
        ? "Créez votre compte et centralisez la gestion de vos produits, dépôts, chantiers et mouvements en quelques minutes."
        : "Un accès oublié n'est pas une perte de contrôle : demandez la réinitialisation de votre mot de passe et retrouvez votre espace SmartStock en toute sérénité.";

  return (
    <div className="relative min-h-screen bg-background lg:grid lg:grid-cols-2">
      {/* ── Brand panel (desktop) ───────────────────────────── */}
      <aside className="relative hidden overflow-hidden bg-[#06110c] text-white lg:flex lg:flex-col">
        {/* Decorative layers */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-32 top-[-10%] h-[28rem] w-[28rem] rounded-full bg-primary/25 blur-[110px]" />
          <div className="absolute -right-24 bottom-[-12%] h-[30rem] w-[30rem] rounded-full bg-emerald-400/10 blur-[120px]" />
          <div
            className="absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                "linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)",
              backgroundSize: "52px 52px",
            }}
          />
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
        </div>

        <div className="relative z-10 flex h-full flex-col p-10 xl:p-14">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-2xl bg-white shadow-glow ring-1 ring-white/20">
              <img
                src={logo}
                alt="SmartStock"
                className="h-full w-full object-cover"
              />
            </div>
            <div>
              <p className="text-lg font-semibold tracking-tight">
                SmartStock
              </p>
              <p className="text-xs text-white/50">
                Solution de gestion de stock
              </p>
            </div>
          </div>

          {/* Hero */}
          <div className="mt-14 max-w-lg xl:mt-20">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-white/70 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
              {eyebrow}
            </span>

            <h2 className="mt-6 text-4xl font-bold leading-[1.12] tracking-tight xl:text-5xl">
              Tout votre stock,
              <br />
              <span className="bg-gradient-to-r from-emerald-300 to-emerald-500 bg-clip-text text-transparent">
                sous contrôle.
              </span>
            </h2>

            <p className="mt-4 max-w-md text-sm leading-relaxed text-white/60 xl:text-base">
              {heroDescription}
            </p>

            <ul className="mt-8 space-y-3.5">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <li
                    key={feature.label}
                    className="flex items-start gap-3 text-sm text-white/75"
                  >
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-400/25">
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    {feature.label}
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Dashboard preview */}
          <div className="mt-auto pt-10">
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.045] p-5 shadow-2xl shadow-black/20 backdrop-blur-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">
                    Aperçu du stock
                  </p>
                  <p className="mt-1 text-sm font-medium text-white/90">
                    Activité des dépôts
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-400/20">
                  <TrendingUp className="h-3 w-3" />
                  +18,4 %
                </span>
              </div>

              <div className="mt-5 flex h-24 items-end gap-2">
                {stockBars.map((height, index) => (
                  <div
                    key={index}
                    className="flex-1 rounded-t-md bg-gradient-to-t from-emerald-500/25 to-emerald-400/80"
                    style={{ height: `${height}%` }}
                  />
                ))}
              </div>

              <div className="mt-5 grid grid-cols-3 gap-3 border-t border-white/10 pt-4">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-white/40">
                    Entrées
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-white/90">
                    1 284
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-white/40">
                    Sorties
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-white/90">
                    986
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-white/40">
                    Dépôts
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-white/90">
                    12
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between text-[11px] text-white/40">
              <span className="inline-flex items-center gap-1.5">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                Tous les systèmes opérationnels
              </span>
              <span className="inline-flex items-center gap-1">
                © {new Date().getFullYear()} SmartStock
                <ArrowUpRight className="h-3 w-3" />
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* ── Form panel ──────────────────────────────────────── */}
      <main className="relative flex min-h-screen flex-col">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -right-40 -top-40 h-80 w-80 rounded-full bg-primary/5 blur-3xl" />
          <div className="absolute -bottom-40 -left-32 h-80 w-80 rounded-full bg-primary/5 blur-3xl" />
        </div>

        {/* Mobile top bar */}
        <div className="relative z-10 flex items-center justify-between px-5 py-5 sm:px-8 lg:hidden">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-white shadow-glow ring-1 ring-black/5">
              <img
                src={logo}
                alt="SmartStock"
                className="h-full w-full object-cover"
              />
            </div>
            <div>
              <p className="text-sm font-semibold leading-none text-foreground">
                SmartStock
              </p>
              <p className="mt-1 text-[10px] text-muted-foreground">
                Gestion de stock
              </p>
            </div>
          </div>
          <ThemeToggle />
        </div>

        {/* Desktop theme toggle */}
        <div className="absolute right-8 top-8 z-20 hidden lg:block">
          <ThemeToggle />
        </div>

        <div className="relative z-10 flex flex-1 items-center justify-center px-5 pb-10 pt-4 sm:px-8 lg:px-12 lg:py-16">
          <div className="w-full max-w-3xl">{children}</div>
        </div>

        <div className="relative z-10 hidden items-center justify-between px-12 pb-8 text-xs text-muted-foreground lg:flex">
          <span className="inline-flex items-center gap-1.5">
            <PackageCheck className="h-3.5 w-3.5 text-primary" />
            Gestion de stock nouvelle génération
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" />
            Connexion sécurisée
          </span>
        </div>
      </main>
    </div>
  );
}

/** Small visual detail used by both auth forms. */
export function AuthTrustNote() {
  return (
    <div className="flex items-center justify-center gap-2 text-[11px] text-muted-foreground">
      <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
      Vos données sont chiffrées et protégées
    </div>
  );
}
