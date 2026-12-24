import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  BarChart3,
  BellRing,
  Bot,
  BrainCircuit,
  Check,
  CircleAlert,
  Factory,
  FilePlus2,
  FileText,
  HardHat,
  Info,
  Layers,
  Lightbulb,
  Lock,
  MessageSquare,
  Package,
  PackageCheck,
  RotateCcw,
  Save,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Truck,
  Warehouse,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PrismMascot } from "@/components/ai/AiAgentWidget";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useAiSettingsStore } from "@/store/aiSettingsStore";
import { cn } from "@/lib/utils";

// ── Configuration model ──────────────────────────────────────────────────

type PermissionKey =
  | "products"
  | "warehouses"
  | "imports"
  | "exports"
  | "requests"
  | "purchaseRequests"
  | "partners"
  | "sites";

type CapabilityKey =
  | "stockAnalysis"
  | "summaries"
  | "conversationalSearch"
  | "replenishment"
  | "purchaseDrafts"
  | "proactiveAlerts"
  | "autoConfirm";

interface ToggleOption<K extends string> {
  key: K;
  title: string;
  description: string;
  icon: LucideIcon;
  tone?: "default" | "sensitive";
}

interface AiConfig {
  permissions: Record<PermissionKey, boolean>;
  capabilities: Record<CapabilityKey, boolean>;
}

const STORAGE_KEY = "smartstock-ai-config-v1";

const PERMISSION_OPTIONS: ToggleOption<PermissionKey>[] = [
  {
    key: "products",
    title: "Produits & stocks",
    description:
      "Consulter les articles, les quantités disponibles, les seuils minimum et les emplacements.",
    icon: Package,
  },
  {
    key: "warehouses",
    title: "Dépôts",
    description:
      "Accéder aux stocks par dépôt et aux mouvements internes entre emplacements.",
    icon: Warehouse,
  },
  {
    key: "imports",
    title: "Entrées (importations)",
    description:
      "Lire les bons d'entrée en attente et confirmés ainsi que leur valorisation.",
    icon: PackageCheck,
  },
  {
    key: "exports",
    title: "Sorties (exportations)",
    description:
      "Lire les sorties en attente et confirmées, par produit et par chantier.",
    icon: Truck,
  },
  {
    key: "requests",
    title: "Demandes d'articles",
    description:
      "Consulter les demandes de matériaux des chantiers et leur statut de validation.",
    icon: Layers,
  },
  {
    key: "purchaseRequests",
    title: "Demandes d'achat",
    description:
      "Accéder aux demandes d'achat en attente et confirmées ainsi qu'à leur contenu.",
    icon: ShoppingCart,
  },
  {
    key: "partners",
    title: "Fournisseurs & fabricants",
    description:
      "Consulter les annuaires fournisseurs et fabricants associés aux produits.",
    icon: Factory,
  },
  {
    key: "sites",
    title: "Chantiers & calendrier",
    description:
      "Consulter les chantiers actifs et les événements planifiés dans le calendrier.",
    icon: HardHat,
  },
];

const CAPABILITY_OPTIONS: ToggleOption<CapabilityKey>[] = [
  {
    key: "stockAnalysis",
    title: "Analyse de stock & alertes",
    description:
      "Détecter les ruptures, les articles sous le seuil minimum et les surstocks.",
    icon: BarChart3,
  },
  {
    key: "summaries",
    title: "Résumés & rapports",
    description:
      "Générer des synthèses d'activité claires à partir des données SmartStock.",
    icon: FileText,
  },
  {
    key: "conversationalSearch",
    title: "Recherche conversationnelle",
    description:
      "Répondre en langage naturel aux questions sur les produits et les opérations.",
    icon: MessageSquare,
  },
  {
    key: "replenishment",
    title: "Suggestions de réapprovisionnement",
    description:
      "Recommander des quantités de réapprovisionnement adaptées à chaque dépôt.",
    icon: Lightbulb,
  },
  {
    key: "purchaseDrafts",
    title: "Brouillons de demandes d'achat",
    description:
      "Préparer des brouillons de demandes d'achat à faire valider par un utilisateur.",
    icon: FilePlus2,
  },
  {
    key: "proactiveAlerts",
    title: "Alertes proactives",
    description:
      "Signaler les anomalies de stock et les échéances importantes sans attendre une question.",
    icon: BellRing,
  },
  {
    key: "autoConfirm",
    title: "Confirmation automatique d'opérations",
    description:
      "Valider certaines opérations sans intervention humaine. À activer avec prudence.",
    icon: ShieldAlert,
    tone: "sensitive",
  },
];

const DEFAULT_CONFIG: AiConfig = {
  permissions: {
    products: true,
    warehouses: true,
    imports: true,
    exports: true,
    requests: true,
    purchaseRequests: true,
    partners: true,
    sites: true,
  },
  capabilities: {
    stockAnalysis: true,
    summaries: true,
    conversationalSearch: true,
    replenishment: true,
    purchaseDrafts: false,
    proactiveAlerts: true,
    autoConfirm: false,
  },
};

function cloneConfig(config: AiConfig): AiConfig {
  return {
    permissions: { ...config.permissions },
    capabilities: { ...config.capabilities },
  };
}

function sanitizeToggleRecord<K extends string>(
  value: unknown,
  options: ToggleOption<K>[],
): Partial<Record<K, boolean>> {
  if (!value || typeof value !== "object") return {};
  const record = value as Record<string, unknown>;
  const result: Partial<Record<K, boolean>> = {};
  for (const option of options) {
    if (typeof record[option.key] === "boolean") {
      result[option.key] = record[option.key] as boolean;
    }
  }
  return result;
}

function loadConfig(): AiConfig {
  if (typeof window === "undefined") return cloneConfig(DEFAULT_CONFIG);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneConfig(DEFAULT_CONFIG);
    const parsed = JSON.parse(raw) as Partial<AiConfig>;
    return {
      permissions: {
        ...DEFAULT_CONFIG.permissions,
        ...sanitizeToggleRecord(parsed.permissions, PERMISSION_OPTIONS),
      },
      capabilities: {
        ...DEFAULT_CONFIG.capabilities,
        ...sanitizeToggleRecord(parsed.capabilities, CAPABILITY_OPTIONS),
      },
    };
  } catch {
    return cloneConfig(DEFAULT_CONFIG);
  }
}

// ── Section component ────────────────────────────────────────────────────

function ConfigSection<K extends string>({
  title,
  description,
  icon: Icon,
  accent,
  options,
  values,
  disabled,
  onToggle,
  onToggleAll,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  accent: string;
  options: ToggleOption<K>[];
  values: Record<K, boolean>;
  disabled: boolean;
  onToggle: (key: K, value: boolean) => void;
  onToggleAll: (value: boolean) => void;
}) {
  const activeCount = options.filter((option) => values[option.key]).length;
  const allOn = activeCount === options.length;

  return (
    <section
      aria-disabled={disabled}
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all duration-300",
        !disabled && "hover:border-cyan-500/25 hover:shadow-[0_14px_40px_-28px_rgba(34,211,238,0.55)]",
      )}
    >
      <div className="flex items-start gap-3 border-b border-border/60 p-5">
        <span
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm",
            accent,
          )}
        >
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              {title}
            </h2>
            <span className="rounded-full border border-border/70 bg-muted/60 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-muted-foreground">
              {activeCount}/{options.length}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>
      </div>

      <div className="flex-1 divide-y divide-border/50 px-5">
        {options.map((option) => {
          const optionId = `ai-config-${option.key}`;
          const checked = values[option.key];
          const isSensitive = option.tone === "sensitive";
          return (
            <div key={option.key} className="flex items-start gap-3 py-3.5">
              <span
                className={cn(
                  "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border",
                  isSensitive
                    ? "border-amber-500/25 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                    : "border-border/60 bg-muted/40 text-cyan-600 dark:text-cyan-300",
                )}
              >
                <option.icon className="h-4 w-4" />
              </span>
              <label
                htmlFor={optionId}
                className={cn(
                  "min-w-0 flex-1",
                  disabled ? "cursor-not-allowed" : "cursor-pointer",
                )}
              >
                <span className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[13px] font-medium leading-tight text-foreground">
                    {option.title}
                  </span>
                  {isSensitive && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-1.5 py-px text-[9px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                      <CircleAlert className="h-2.5 w-2.5" />
                      Sensible
                    </span>
                  )}
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                  {option.description}
                </span>
              </label>
              <Switch
                id={optionId}
                checked={checked}
                onCheckedChange={(value) => onToggle(option.key, value)}
                disabled={disabled}
                aria-label={option.title}
                className="mt-1 [&>span]:bg-white [&>span]:shadow-sm data-[state=checked]:!bg-cyan-500 dark:data-[state=checked]:!bg-cyan-400"
              />
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-border/60 bg-muted/20 px-5 py-3">
        <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          {disabled ? (
            <>
              <Lock className="h-3 w-3 shrink-0" />
              Verrouillé tant que l'agent est désactivé
            </>
          ) : (
            <>
              <Check className="h-3 w-3 shrink-0 text-cyan-500" />
              {activeCount} option{activeCount > 1 ? "s" : ""} active
              {activeCount > 1 ? "s" : ""}
            </>
          )}
        </span>
        <button
          type="button"
          onClick={() => onToggleAll(!allOn)}
          disabled={disabled}
          className="rounded-lg px-2 py-1 text-[11px] font-semibold text-cyan-700 outline-none transition-colors hover:bg-cyan-500/10 focus-visible:ring-2 focus-visible:ring-cyan-500/50 disabled:cursor-not-allowed disabled:opacity-50 dark:text-cyan-300"
        >
          {allOn ? "Tout désactiver" : "Tout activer"}
        </button>
      </div>
    </section>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────

export function AiConfiguration() {
  const isEnabled = useAiSettingsStore((state) => state.enabled);
  const settingsLoading = useAiSettingsStore((state) => state.loading);
  const settingsUpdating = useAiSettingsStore((state) => state.updating);
  const setAgentEnabled = useAiSettingsStore((state) => state.setEnabled);

  const [saved, setSaved] = useState<AiConfig>(() => loadConfig());
  const [draft, setDraft] = useState<AiConfig>(saved);

  const dirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(saved),
    [draft, saved],
  );
  const isDefault = useMemo(
    () => JSON.stringify(draft) === JSON.stringify(DEFAULT_CONFIG),
    [draft],
  );

  const enabledPermissions = PERMISSION_OPTIONS.filter(
    (option) => draft.permissions[option.key],
  ).length;
  const enabledCapabilities = CAPABILITY_OPTIONS.filter(
    (option) => draft.capabilities[option.key],
  ).length;

  const handleToggleEnabled = async (value: boolean) => {
    if (settingsLoading || settingsUpdating) return;
    try {
      const nextEnabled = await setAgentEnabled(value);
      toast.success(
        nextEnabled
          ? "Assistant SmartStock AI activé"
          : "Assistant SmartStock AI désactivé",
      );
    } catch {
      toast.error("Impossible de mettre à jour l'état de l'assistant");
    }
  };

  const handleTogglePermission = (key: PermissionKey, value: boolean) => {
    if (!isEnabled) return;
    setDraft((prev) => ({
      ...prev,
      permissions: { ...prev.permissions, [key]: value },
    }));
  };

  const handleToggleAllPermissions = (value: boolean) => {
    if (!isEnabled) return;
    setDraft((prev) => ({
      ...prev,
      permissions: Object.fromEntries(
        PERMISSION_OPTIONS.map((option) => [option.key, value]),
      ) as Record<PermissionKey, boolean>,
    }));
  };

  const handleToggleCapability = (key: CapabilityKey, value: boolean) => {
    if (!isEnabled) return;
    setDraft((prev) => ({
      ...prev,
      capabilities: { ...prev.capabilities, [key]: value },
    }));
  };

  const handleToggleAllCapabilities = (value: boolean) => {
    if (!isEnabled) return;
    setDraft((prev) => ({
      ...prev,
      capabilities: Object.fromEntries(
        CAPABILITY_OPTIONS.map((option) => [option.key, value]),
      ) as Record<CapabilityKey, boolean>,
    }));
  };

  const handleSave = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
      toast.error("Impossible d'enregistrer la configuration dans ce navigateur");
      return;
    }
    setSaved(cloneConfig(draft));
    toast.success("Configuration de l'IA enregistrée localement");
  };

  const handleReset = () => {
    setDraft(cloneConfig(DEFAULT_CONFIG));
    toast.info("Paramètres par défaut restaurés — pensez à enregistrer");
  };

  return (
    <DashboardLayout>
      <div className="mx-auto w-full max-w-6xl pb-16">
        {/* Page header */}
        <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
              <span
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute inset-0 rounded-full bg-cyan-400/20 blur-xl transition-opacity duration-300",
                  isEnabled ? "opacity-100" : "opacity-0",
                )}
              />
              <PrismMascot size="lg" active={isEnabled} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  Configuration de l'IA
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-300">
                  <Sparkles className="h-2.5 w-2.5" />
                  Paramètres de l'agent
                </span>
              </div>
              <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                Contrôlez l'activation de l'assistant SmartStock AI, les données
                auxquelles il a accès et les actions qu'il peut réaliser.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:items-end">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleReset}
                disabled={isDefault || !isEnabled}
                className="h-10 gap-2 border-border shadow-sm"
              >
                <RotateCcw className="h-4 w-4" />
                Réinitialiser
              </Button>
              <Button
                type="button"
                onClick={handleSave}
                disabled={!dirty}
                className="h-10 gap-2 border-0 bg-gradient-to-r from-cyan-500 to-indigo-500 text-white shadow-[0_10px_28px_-14px_rgba(34,211,238,0.9)] transition-all hover:from-cyan-400 hover:to-indigo-400"
              >
                <Save className="h-4 w-4" />
                Enregistrer
              </Button>
            </div>
            {dirty ? (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                Modifications non enregistrées
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                <Check className="h-3 w-3 text-cyan-500" />
                Configuration à jour
              </span>
            )}
          </div>
        </div>

        {/* Master switch */}
        <section
          className={cn(
            "relative mb-6 overflow-hidden rounded-2xl border bg-card p-5 shadow-sm transition-all duration-300 sm:p-6",
            isEnabled
              ? "border-cyan-500/30 shadow-[0_18px_50px_-34px_rgba(34,211,238,0.8)]"
              : "border-border",
          )}
        >
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0 bg-gradient-to-r from-cyan-500/[0.07] via-indigo-500/[0.05] to-fuchsia-500/[0.07] transition-opacity duration-300",
              isEnabled ? "opacity-100" : "opacity-0",
            )}
          />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <span
                className={cn(
                  "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border transition-colors duration-300",
                  isEnabled
                    ? "border-cyan-500/30 bg-gradient-to-br from-cyan-500/20 via-indigo-500/15 to-fuchsia-500/20 text-cyan-600 dark:text-cyan-300"
                    : "border-border bg-muted/50 text-muted-foreground",
                )}
              >
                <Bot className="h-6 w-6" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold tracking-tight text-foreground">
                    Activer l'assistant SmartStock AI
                  </h2>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                      isEnabled
                        ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300"
                        : "border-border bg-muted text-muted-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        isEnabled
                          ? "bg-cyan-500 shadow-[0_0_8px_rgba(34,211,238,0.9)]"
                          : "bg-muted-foreground/50",
                      )}
                    />
                    {isEnabled ? "Agent actif" : "Agent désactivé"}
                  </span>
                </div>
                <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                  Autorisez l'agent à répondre aux questions de l'équipe et à
                  exploiter les données de la plateforme. En le désactivant,
                  toutes les options ci-dessous sont verrouillées.
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3 sm:pl-6">
              <span
                className={cn(
                  "text-xs font-semibold",
                  isEnabled
                    ? "text-cyan-700 dark:text-cyan-300"
                    : "text-muted-foreground",
                )}
              >
                {isEnabled ? "Activé" : "Désactivé"}
              </span>
              <Switch
                checked={isEnabled}
                onCheckedChange={(value) => void handleToggleEnabled(value)}
                disabled={settingsLoading || settingsUpdating}
                aria-label="Activer l'assistant SmartStock AI"
                className="[&>span]:bg-white [&>span]:shadow-sm data-[state=checked]:!bg-cyan-500 dark:data-[state=checked]:!bg-cyan-400"
              />
            </div>
          </div>

          {!isEnabled && (
            <div className="relative mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/[0.08] px-3.5 py-2.5 text-xs leading-relaxed text-amber-700 dark:text-amber-300">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                L'agent est désactivé : les permissions et les capacités
                ci-dessous sont verrouillées et ne peuvent pas être modifiées.
                Réactivez l'agent pour ajuster ces options.
              </span>
            </div>
          )}
        </section>

        {/* Lockable sections */}
        <div
          aria-disabled={!isEnabled}
          className={cn(
            "grid gap-6 transition-all duration-300 lg:grid-cols-2",
            !isEnabled && "opacity-55 saturate-[0.4]",
          )}
        >
          <ConfigSection
            title="Permissions de l'IA"
            description="Choisissez les données SmartStock que l'assistant est autorisé à consulter."
            icon={ShieldCheck}
            accent="from-cyan-500 to-indigo-500"
            options={PERMISSION_OPTIONS}
            values={draft.permissions}
            disabled={!isEnabled}
            onToggle={handleTogglePermission}
            onToggleAll={handleToggleAllPermissions}
          />
          <ConfigSection
            title="Capacités du système"
            description="Définissez ce que l'assistant peut analyser, produire ou déclencher."
            icon={Zap}
            accent="from-indigo-500 to-fuchsia-500"
            options={CAPABILITY_OPTIONS}
            values={draft.capabilities}
            disabled={!isEnabled}
            onToggle={handleToggleCapability}
            onToggleAll={handleToggleAllCapabilities}
          />
        </div>

        {/* Summary + local-only notice */}
        <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-dashed border-border bg-muted/20 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border/60 bg-card text-indigo-500 dark:text-indigo-300">
              <BrainCircuit className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[13px] font-medium text-foreground">
                {isEnabled
                  ? `${enabledPermissions}/${PERMISSION_OPTIONS.length} permissions actives · ${enabledCapabilities}/${CAPABILITY_OPTIONS.length} capacités actives`
                  : "Assistant désactivé — aucune permission ni capacité n'est appliquée"}
              </p>
              <p className="mt-0.5 flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                L'activation de l'agent est enregistrée sur le serveur.
                Les permissions et capacités sont enregistrées uniquement dans
                ce navigateur (localStorage) pour le moment.
              </p>
            </div>
          </div>
          {isEnabled && (
            <div className="flex shrink-0 flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-medium text-cyan-700 dark:text-cyan-300">
                <ShieldCheck className="h-3 w-3" />
                {enabledPermissions} accès
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-fuchsia-500/25 bg-fuchsia-500/10 px-2.5 py-1 text-[11px] font-medium text-fuchsia-700 dark:text-fuchsia-300">
                <Zap className="h-3 w-3" />
                {enabledCapabilities} capacités
              </span>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
