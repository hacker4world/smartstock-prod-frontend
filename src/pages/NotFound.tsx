import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Compass, Home, MapPinOff, SearchX } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import logo from "@/assets/logo.jpg";

export function NotFound() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Page introuvable · SmartStock";
    return () => {
      document.title = previousTitle;
    };
  }, []);

  const attemptedPath = `${location.pathname}${location.search}`;

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background text-foreground">
      {/* ── Decorative background ───────────────────────────── */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-48 left-1/2 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full bg-primary/15 blur-[120px]" />
        <div className="absolute -bottom-48 -left-24 h-[26rem] w-[26rem] rounded-full bg-emerald-400/10 blur-[110px]" />
        <div className="absolute -bottom-40 -right-24 h-[26rem] w-[26rem] rounded-full bg-teal-400/10 blur-[110px]" />
        <div
          className="absolute inset-0 opacity-[0.035] dark:opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(to right, hsl(var(--foreground)) 1px, transparent 1px), linear-gradient(to bottom, hsl(var(--foreground)) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
            maskImage:
              "radial-gradient(ellipse at center, black 30%, transparent 72%)",
            WebkitMaskImage:
              "radial-gradient(ellipse at center, black 30%, transparent 72%)",
          }}
        />
      </div>

      {/* ── Top bar ─────────────────────────────────────────── */}
      <header className="relative z-10 flex items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
        <Link
          to="/"
          className="group flex items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-white shadow-lg shadow-primary/25 ring-1 ring-white/20 transition-transform duration-200 group-hover:scale-105">
            <img
              src={logo}
              alt="SmartStock"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="text-left">
            <p className="text-sm font-semibold leading-none tracking-tight text-foreground">
              SmartStock
            </p>
            <p className="mt-1 text-[10px] text-muted-foreground">
              Gestion de stock
            </p>
          </div>
        </Link>
        <ThemeToggle />
      </header>

      {/* ── Main content ────────────────────────────────────── */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-xl animate-fade-in text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-primary">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:animate-none" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
            </span>
            Erreur 404
          </span>

          {/* 4 [lost compass] 4 */}
          <div
            className="mt-6 flex select-none items-center justify-center gap-1.5 sm:gap-3"
            role="img"
            aria-label="Erreur 404"
          >
            <span
              aria-hidden="true"
              className="bg-gradient-to-b from-foreground via-foreground/80 to-foreground/30 bg-clip-text text-[7rem] font-black leading-none tracking-tighter text-transparent sm:text-[10rem] lg:text-[11.5rem]"
            >
              4
            </span>

            <div
              aria-hidden="true"
              className="relative flex h-24 w-24 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-card/70 shadow-[0_24px_70px_-32px_hsl(220_50%_3%/0.45)] backdrop-blur-xl sm:h-36 sm:w-36 lg:h-[10.5rem] lg:w-[10.5rem]"
            >
              <div className="absolute inset-2 rounded-full border border-dashed border-primary/25 sm:inset-3" />
              <div className="absolute inset-0 rounded-full bg-primary/10 blur-xl" />
              <Compass
                className="relative h-11 w-11 animate-spin text-primary [animation-duration:18s] motion-reduce:animate-none sm:h-16 sm:w-16"
                strokeWidth={1.5}
              />
            </div>

            <span
              aria-hidden="true"
              className="bg-gradient-to-b from-foreground via-foreground/80 to-foreground/30 bg-clip-text text-[7rem] font-black leading-none tracking-tighter text-transparent sm:text-[10rem] lg:text-[11.5rem]"
            >
              4
            </span>
          </div>

          <h1 className="mt-6 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Page introuvable
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
            Oups ! La page que vous recherchez n'existe pas, a été déplacée ou
            n'est plus disponible. Revenez sur le bon chemin pour continuer à
            gérer votre stock.
          </p>

          {attemptedPath && attemptedPath !== "/" && (
            <div className="mx-auto mt-6 flex max-w-full items-center justify-center">
              <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-border/70 bg-muted/50 px-3.5 py-1.5 text-xs text-muted-foreground">
                <SearchX className="h-3.5 w-3.5 shrink-0 text-primary" />
                <span className="truncate font-mono">{attemptedPath}</span>
              </span>
            </div>
          )}

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button
              asChild
              size="lg"
              className="h-12 w-full rounded-xl px-6 text-sm font-semibold shadow-lg shadow-primary/20 transition-all hover:shadow-xl hover:shadow-primary/25 sm:w-auto"
            >
              <Link to="/">
                <Home className="h-4 w-4" />
                Retour à l'accueil
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => navigate(-1)}
              className="h-12 w-full rounded-xl border-border/80 px-6 text-sm font-medium sm:w-auto"
            >
              <ArrowLeft className="h-4 w-4" />
              Page précédente
            </Button>
          </div>

          <p className="mt-7 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <MapPinOff className="h-3.5 w-3.5 text-primary" />
            Si vous pensez qu'il s'agit d'une erreur, contactez votre
            administrateur.
          </p>
        </div>
      </main>

      {/* ── Footer ──────────────────────────────────────────── */}
      <footer className="relative z-10 flex items-center justify-center px-5 pb-6 text-[11px] text-muted-foreground sm:px-8">
        © {new Date().getFullYear()} SmartStock · Solution de gestion de stock
      </footer>
    </div>
  );
}
