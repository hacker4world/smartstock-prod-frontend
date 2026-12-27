import { KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  BrainCircuit,
  Building2,
  Check,
  ChevronDown,
  Copy,
  LayoutDashboard,
  Loader2,
  MessageSquare,
  PackageSearch,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Trash2,
  Truck,
  X,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { PrismMascot } from "@/components/ai/AiAgentWidget";
import {
  AGENT_FEEDBACK_FALLBACK,
  AgentFeedbackSteps,
} from "@/components/ai/AgentFeedbackSteps";
import {
  AiAttachmentButton,
  AiAttachmentPreviewStrip,
  AiMessageImages,
  downscaleAiImageIfNeeded,
  extractClipboardImage,
  extractDroppedImage,
  validateAiImageFile,
} from "@/components/ai/AiImageAttachments";
import { MarkdownMessage } from "@/components/ai/MarkdownMessage";
import type { AiAgentFeedbackEvent } from "@/models/AiAgentFeedback.model";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useAiAgentStore } from "@/store/aiAgentStore";
import { useAiSettingsStore } from "@/store/aiSettingsStore";
import { useAuthStore } from "@/store/authStore";

const SIDEBAR_STORAGE_KEY = "smartstock-ai-sidebar-open";
const AGENT_MODE_STORAGE_KEY = "smartstock-ai-agent-mode";

type AgentMode = "fast" | "balanced" | "powerful";

const AGENT_MODES: ReadonlyArray<{
  value: AgentMode;
  label: string;
  description: string;
  icon: LucideIcon;
  iconClass: string;
}> = [
  {
    value: "fast",
    label: "Rapide",
    description: "Réponses rapides pour les questions simples",
    icon: Zap,
    iconClass: "text-amber-500 dark:text-amber-400",
  },
  {
    value: "balanced",
    label: "Équilibré",
    description: "Bon compromis entre rapidité et profondeur d'analyse",
    icon: Sparkles,
    iconClass: "text-cyan-600 dark:text-cyan-400",
  },
  {
    value: "powerful",
    label: "Puissant",
    description: "Analyse approfondie pour les questions complexes",
    icon: BrainCircuit,
    iconClass: "text-violet-600 dark:text-violet-400",
  },
];


const STARTER_PROMPTS = [
  {
    title: "Alertes de stock",
    description: "Repérez les articles proches de leur seuil minimum",
    prompt:
      "Quels produits sont actuellement en dessous du stock minimum ? Liste-les avec leur stock actuel et leur stock minimum.",
    icon: PackageSearch,
  },
  {
    title: "Importations en attente",
    description: "Consultez les livraisons entrantes à confirmer",
    prompt:
      "Résume les importations en attente : nombre, produits concernés et valeur totale.",
    icon: Truck,
  },
  {
    title: "Demandes des chantiers",
    description: "Suivez les demandes de matériaux non confirmées",
    prompt:
      "Résume les demandes de produits des chantiers en attente et indique celles qui ne sont pas encore confirmées.",
    icon: Building2,
  },
  {
    title: "Vue des dépôts",
    description: "Obtenez une synthèse du stock par dépôt",
    prompt:
      "Donne-moi une vue d'ensemble du stock par dépôt : quels dépôts détiennent le plus de stock et quels produits sont faibles ou en rupture ?",
    icon: BarChart3,
  },
];

/** Strips the most common Markdown noise so conversation previews stay clean. */
function toPreview(content: string): string {
  return content
    .replace(/[#*_`>~|]+/g, " ")
    .replace(/\[(.*?)\]\(.*?\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function getInitials(
  firstname?: string,
  lastname?: string,
  username?: string,
): string {
  const initials = `${firstname?.[0] ?? ""}${lastname?.[0] ?? ""}`.trim();
  if (initials) return initials.toUpperCase();
  return (username?.[0] ?? "U").toUpperCase();
}

function ThinkingIndicator({
  feedback,
}: {
  feedback?: AiAgentFeedbackEvent | null;
}) {
  return (
    <div className="flex animate-ai-message-in items-start gap-3.5">
      <div className="relative mt-0.5 shrink-0">
        <span className="pointer-events-none absolute -inset-1 rounded-full bg-cyan-400/25 blur-md" />
        <PrismMascot size="sm" active />
      </div>

      <div className="flex min-w-0 flex-col gap-1.5">
        <div className="flex items-center gap-2 px-1">
          <span className="text-xs font-semibold text-foreground">
            SmartStock AI
          </span>
          <span className="rounded-md border border-indigo-500/25 bg-indigo-500/10 px-1.5 py-px text-[9px] font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-300">
            IA
          </span>
        </div>

        <div
          aria-live="polite"
          className={cn(
            "rounded-2xl rounded-tl-md border border-border/60 bg-card/80 shadow-sm backdrop-blur-sm",
            feedback
              ? "min-w-[260px] max-w-[560px] px-4 py-3"
              : "flex items-center gap-3 px-4 py-3.5",
          )}
        >
          {feedback ? (
            <AgentFeedbackSteps step={feedback} />
          ) : (
            <>
              <span className="flex items-center gap-1">
                {[0, 1, 2].map((dot) => (
                  <span
                    key={dot}
                    className="h-1.5 w-1.5 animate-bounce rounded-full bg-cyan-400 [animation-delay:-0.2s]"
                    style={{ animationDelay: `${dot * 0.16}s` }}
                  />
                ))}
              </span>
              <span className="ai-text-shimmer text-xs font-medium">
                {AGENT_FEEDBACK_FALLBACK}
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function AiAssistant() {
  const navigate = useNavigate();
  const {
    conversations,
    activeConversationId,
    loadingConversationIds,
    loadingHistoryIds,
    agentFeedbackByConversation,
    conversationsLoading,
    conversationsError,
    fetchConversations,
    selectConversation,
    createNewConversation,
    deleteConversation,
    sendMessage,
    retryMessage,
  } = useAiAgentStore();
  const account = useAuthStore((state) => state.account);
  const aiEnabled = useAiSettingsStore((state) => state.enabled);
  const aiSettingsInitialized = useAiSettingsStore(
    (state) => state.initialized,
  );
  const fetchAiSettings = useAiSettingsStore((state) => state.fetchSettings);

  const [sidebarOpen, setSidebarOpen] = useState(() => {
    if (typeof window === "undefined") return true;
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) !== "collapsed";
  });
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [pendingImage, setPendingImage] = useState<{
    file: File;
    previewUrl: string;
  } | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [agentMode, setAgentMode] = useState<AgentMode>(() => {
    if (typeof window === "undefined") return "balanced";
    const stored = window.localStorage.getItem(AGENT_MODE_STORAGE_KEY);
    return AGENT_MODES.some((mode) => mode.value === stored)
      ? (stored as AgentMode)
      : "balanced";
  });

  const scrollContainerRef = useRef<HTMLElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const nearBottomRef = useRef(true);

  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) ?? conversations[0];
  const messages = activeConversation?.messages ?? [];
  const isActiveLoading = Boolean(
    loadingConversationIds[activeConversation?.id ?? activeConversationId],
  );
  const isHistoryLoading = Boolean(
    loadingHistoryIds[activeConversation?.id ?? activeConversationId],
  );
  const agentFeedback =
    agentFeedbackByConversation[activeConversation?.id ?? activeConversationId];
  const isBusy = isActiveLoading || isHistoryLoading;

  /**
   * The store seeds every conversation with a welcome message. On the full page
   * the hero acts as the welcome, so the seeded greeting is hidden until the
   * visitor actually starts the conversation.
   */
  const hasUserMessage = messages.some((message) => message.role === "user");
  const visibleMessages = hasUserMessage
    ? messages.filter((message, index) => !(index === 0 && message.role === "assistant"))
    : [];
  const showHero = visibleMessages.length === 0 && !isHistoryLoading;

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.content.toLowerCase().includes(q)),
    );
  }, [conversations, searchQuery]);

  const firstName = account?.firstname?.trim();
  const initials = getInitials(
    account?.firstname,
    account?.lastname,
    account?.username,
  );
  const fullName = [account?.firstname, account?.lastname]
    .filter(Boolean)
    .join(" ");

  useEffect(() => {
    if (!aiSettingsInitialized) void fetchAiSettings();
  }, [aiSettingsInitialized, fetchAiSettings]);

  useEffect(() => {
    void fetchConversations();
  }, [fetchConversations]);

  useEffect(() => {
    window.localStorage.setItem(
      SIDEBAR_STORAGE_KEY,
      sidebarOpen ? "open" : "collapsed",
    );
  }, [sidebarOpen]);

  useEffect(() => {
    window.localStorage.setItem(AGENT_MODE_STORAGE_KEY, agentMode);
  }, [agentMode]);

  useEffect(() => {
    if (!mobileSidebarOpen) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") setMobileSidebarOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileSidebarOpen]);

  useEffect(() => {
    nearBottomRef.current = true;
    setShowScrollButton(false);
    const container = scrollContainerRef.current;
    if (container) container.scrollTop = container.scrollHeight;
  }, [activeConversationId]);

  useEffect(() => {
    if (!showHero) return;
    const container = scrollContainerRef.current;
    if (container) container.scrollTop = 0;
  }, [showHero]);

  useEffect(() => {
    if (!nearBottomRef.current) return;
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, isActiveLoading, agentFeedback, activeConversationId]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
  }, [draft]);

  const handleCollapseSidebar = () => {
    setSidebarOpen(false);
    setMobileSidebarOpen(false);
  };

  const handleScroll = () => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const distance =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    nearBottomRef.current = distance < 120;
    setShowScrollButton(distance > 220);
  };

  const scrollToBottom = () => {
    nearBottomRef.current = true;
    setShowScrollButton(false);
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  };

  const clearPendingImage = () => {
    setPendingImage((prev) => {
      if (prev?.previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(prev.previewUrl);
      }
      return null;
    });
    setImageError(null);
  };

  useEffect(() => {
    return () => {
      if (pendingImage?.previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(pendingImage.previewUrl);
      }
    };
  }, [pendingImage]);

  const handleSelectImage = async (file: File) => {
    const validationError = validateAiImageFile(file);
    if (validationError) {
      setImageError(validationError);
      return;
    }
    setImageError(null);
    const prepared = await downscaleAiImageIfNeeded(file);
    const previewUrl =
      typeof URL.createObjectURL === "function"
        ? URL.createObjectURL(prepared)
        : "";
    setPendingImage((prev) => {
      if (prev?.previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(prev.previewUrl);
      }
      return { file: prepared, previewUrl };
    });
  };

  const handleSend = () => {
    if ((!draft.trim() && !pendingImage) || isBusy) return;
    nearBottomRef.current = true;
    const files = pendingImage ? [pendingImage.file] : undefined;
    void sendMessage(draft, files);
    setDraft("");
    clearPendingImage();
    textareaRef.current?.focus();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isBusy) handleSend();
    }
  };

  const handleRetryMessage = (messageId: string) => {
    if (isBusy) return;
    nearBottomRef.current = true;
    void retryMessage(messageId);
    textareaRef.current?.focus();
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
  };

  const handleSelectConversation = (id: string) => {
    selectConversation(id);
    setMobileSidebarOpen(false);
  };

  const handleNewChat = () => {
    createNewConversation();
    setDraft("");
    setMobileSidebarOpen(false);
    nearBottomRef.current = true;
    textareaRef.current?.focus();
  };

  const renderSidebar = (variant: "desktop" | "mobile") => (
    <div className="flex h-full flex-col bg-sidebar/85 text-sidebar-foreground backdrop-blur-2xl">
      {/* Brand */}
      <div className="flex items-center gap-3 border-b border-sidebar-border/60 px-4 py-4">
        <div className="relative flex h-10 w-10 shrink-0 items-center justify-center">
          <span className="pointer-events-none absolute inset-0 rounded-full bg-cyan-400/20 blur-md" />
          <PrismMascot size="sm" active />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-sm font-semibold tracking-tight text-foreground">
              SmartStock AI
            </p>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-cyan-600 dark:text-cyan-300">
              <span className="h-1 w-1 rounded-full bg-cyan-400 shadow-[0_0_6px_rgba(34,211,238,0.9)]" />
              En direct
            </span>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
            Assistant inventaire
          </p>
        </div>
        <button
          type="button"
          onClick={
            variant === "desktop"
              ? handleCollapseSidebar
              : () => setMobileSidebarOpen(false)
          }
          title={variant === "desktop" ? "Réduire le panneau" : "Fermer"}
          aria-label={
            variant === "desktop"
              ? "Réduire le panneau des conversations"
              : "Fermer le panneau des conversations"
          }
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/40"
        >
          {variant === "desktop" ? (
            <PanelLeftClose className="h-4 w-4" />
          ) : (
            <X className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* New conversation + search */}
      <div className="space-y-2.5 px-3 pb-2 pt-3.5">
        <button
          type="button"
          onClick={handleNewChat}
          className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-cyan-500 via-indigo-500 to-fuchsia-500 px-3 py-2.5 text-sm font-semibold text-white shadow-[0_10px_25px_-12px_rgba(99,102,241,0.9)] transition-all duration-200 hover:brightness-105 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar"
        >
          <span className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/20 to-transparent opacity-70" />
          <Plus className="relative h-4 w-4" />
          <span className="relative">Nouvelle conversation</span>
        </button>

        <div className="flex items-center gap-2 rounded-xl border border-sidebar-border/70 bg-background/50 px-3 py-2 transition-all focus-within:border-cyan-500/50 focus-within:bg-background focus-within:ring-2 focus-within:ring-cyan-500/10">
          <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher une conversation…"
            aria-label="Rechercher une conversation"
            className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Effacer la recherche"
              className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded text-muted-foreground transition-colors hover:text-foreground"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* Conversation history */}
      <div className="flex-1 overflow-y-auto px-3 py-2">
        <div className="flex items-center justify-between px-2 pb-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Historique
          </p>
          <span className="rounded-full bg-sidebar-accent px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground">
            {conversationsLoading ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              filteredConversations.length
            )}
          </span>
        </div>

        {conversationsError && (
          <div className="mb-2 rounded-lg border border-destructive/30 bg-destructive/10 px-2.5 py-2 text-[11px] leading-relaxed text-destructive">
            {conversationsError}
          </div>
        )}

        {filteredConversations.length === 0 ? (
          <div className="flex flex-col items-center px-3 py-10 text-center">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-sidebar-border/60 bg-background/50 text-muted-foreground">
              <Search className="h-4 w-4" />
            </span>
            <p className="mt-3 text-xs font-medium text-foreground">
              {conversations.length === 0
                ? "Aucune conversation"
                : "Aucun résultat"}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              {searchQuery
                ? `Rien ne correspond à « ${searchQuery} ».`
                : "Lancez une nouvelle conversation pour commencer."}
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {filteredConversations.map((conv) => {
              const isActive = conv.id === activeConversation?.id;
              const lastMsg = conv.messages[conv.messages.length - 1];
              const preview = lastMsg
                ? toPreview(lastMsg.content) ||
                  (lastMsg.images?.length ? "Analyse d'image" : "")
                : conv.remoteId !== undefined && !conv.messagesLoaded
                  ? "Ouvrir pour charger l'historique"
                  : "";

              return (
                <div
                  key={conv.id}
                  onClick={() => handleSelectConversation(conv.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleSelectConversation(conv.id);
                    }
                  }}
                  className={cn(
                    "group relative flex cursor-pointer items-start gap-2.5 rounded-xl border px-2.5 py-2.5 outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-cyan-500/40",
                    isActive
                      ? "border-cyan-500/30 bg-gradient-to-r from-cyan-500/[0.14] via-indigo-500/[0.08] to-fuchsia-500/[0.06] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
                      : "border-transparent hover:bg-sidebar-accent/70",
                  )}
                >
                  {isActive && (
                    <span className="absolute left-0 top-1/2 h-7 w-[3px] -translate-y-1/2 rounded-r-full bg-gradient-to-b from-cyan-400 via-indigo-400 to-fuchsia-400" />
                  )}

                  <span
                    className={cn(
                      "mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-colors",
                      isActive
                        ? "border-cyan-500/30 bg-cyan-500/15 text-cyan-600 dark:text-cyan-300"
                        : "border-sidebar-border/60 bg-background/40 text-muted-foreground",
                    )}
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p
                        className={cn(
                          "truncate text-[13px] font-medium",
                          isActive ? "text-foreground" : "text-sidebar-foreground",
                        )}
                      >
                        {conv.title}
                      </p>
                      <span className="shrink-0 text-[10px] text-muted-foreground">
                        {conv.updatedAt}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] leading-relaxed text-muted-foreground">
                      {preview || "Aucun message pour le moment"}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void deleteConversation(conv.id);
                    }}
                    title="Supprimer la conversation"
                    aria-label={`Supprimer ${conv.title}`}
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-100 transition-all hover:bg-destructive/15 hover:text-destructive focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive/40 lg:opacity-0 lg:group-hover:opacity-100"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="space-y-2 border-t border-sidebar-border/60 p-3">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="group flex w-full items-center gap-2.5 rounded-xl border border-sidebar-border/70 bg-background/50 px-3 py-2.5 text-xs font-medium text-foreground transition-all hover:border-cyan-500/40 hover:bg-sidebar-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/40"
        >
          <LayoutDashboard className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-cyan-500" />
          Tableau de bord
          <ArrowLeft className="ml-auto h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:-translate-x-0.5" />
        </button>

        {account && (
          <div className="flex items-center gap-2.5 px-1 py-1">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500 via-indigo-500 to-fuchsia-500 text-[11px] font-semibold text-white shadow-sm">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-foreground">
                {fullName || account.username}
              </p>
              <p className="truncate text-[10px] text-muted-foreground">
                {account.role?.name ?? account.username}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  if (!aiSettingsInitialized) {
    return (
      <div className="flex h-[100dvh] w-full items-center justify-center bg-background text-foreground">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Vérification de l'assistant…
        </div>
      </div>
    );
  }

  if (!aiEnabled) {
    return (
      <div className="relative flex h-[100dvh] w-full items-center justify-center overflow-hidden bg-background px-4 text-foreground">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 65% 45% at 50% 0%, rgba(245,158,11,0.12), transparent 72%)",
          }}
        />
        <div
          role="alert"
          className="relative z-10 flex w-full max-w-md flex-col items-center rounded-3xl border border-amber-500/25 bg-card/90 px-6 py-8 text-center shadow-2xl backdrop-blur-xl sm:px-8"
        >
          <div className="relative flex h-20 w-20 items-center justify-center">
            <span className="pointer-events-none absolute inset-0 rounded-full bg-amber-500/15 blur-2xl" />
            <PrismMascot size="xl" active={false} />
          </div>

          <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
            <AlertTriangle className="h-3.5 w-3.5" />
            Assistant désactivé
          </span>

          <h1 className="mt-4 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            L'assistant SmartStock AI est désactivé
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Une erreur s'est produite : l'agent IA est actuellement désactivé.
            Activez l'assistant depuis la configuration pour pouvoir discuter
            avec SmartStock AI.
          </p>

          <div className="mt-6 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => navigate("/config/ai/permissions")}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-4 text-sm font-semibold text-white shadow-[0_10px_24px_-12px_rgba(99,102,241,0.9)] transition-all hover:from-cyan-400 hover:to-indigo-400 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/40"
            >
              <Sparkles className="h-4 w-4" />
              Configurer l'IA
            </button>
            <button
              type="button"
              onClick={() => navigate("/")}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/40"
            >
              <LayoutDashboard className="h-4 w-4" />
              Tableau de bord
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-[100dvh] w-full overflow-hidden bg-background text-foreground">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 overflow-hidden border-r border-border/60 transition-all duration-300 ease-out lg:block",
          sidebarOpen ? "w-[300px]" : "w-0 border-r-0",
        )}
      >
        <div className="h-full w-[300px]">{renderSidebar("desktop")}</div>
      </aside>

      {/* Mobile sidebar */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-sm"
            onClick={() => setMobileSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-[300px] animate-slide-in border-r border-border shadow-2xl">
            {renderSidebar("mobile")}
          </aside>
        </div>
      )}

      {/* Chat workspace */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* Ambient background */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 70% 48% at 50% -8%, rgba(34,211,238,0.16), transparent 72%), radial-gradient(ellipse 45% 40% at 88% 12%, rgba(168,85,247,0.10), transparent 70%)",
            }}
          />
          <div className="absolute -bottom-40 -left-24 h-80 w-80 rounded-full bg-indigo-500/10 blur-3xl" />
          <div className="absolute -right-24 top-1/3 h-72 w-72 rounded-full bg-fuchsia-500/[0.08] blur-3xl" />
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                "linear-gradient(to right, hsl(var(--border) / 0.45) 1px, transparent 1px), linear-gradient(to bottom, hsl(var(--border) / 0.45) 1px, transparent 1px)",
              backgroundSize: "48px 48px",
              maskImage:
                "radial-gradient(ellipse 65% 55% at 50% 28%, black, transparent 78%)",
              WebkitMaskImage:
                "radial-gradient(ellipse 65% 55% at 50% 28%, black, transparent 78%)",
            }}
          />
        </div>

        {/* Top bar */}
        <header className="relative z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border/60 bg-background/70 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Ouvrir le panneau des conversations"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border/60 bg-card/60 text-muted-foreground transition-colors hover:border-cyan-500/40 hover:text-foreground lg:hidden"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              title={sidebarOpen ? "Réduire le panneau" : "Déployer le panneau"}
              aria-label={
                sidebarOpen ? "Réduire le panneau" : "Déployer le panneau"
              }
              className={cn(
                "hidden h-9 w-9 items-center justify-center rounded-xl transition-all lg:inline-flex",
                sidebarOpen
                  ? "text-muted-foreground hover:bg-muted hover:text-foreground"
                  : "border border-cyan-500/30 bg-cyan-500/10 text-cyan-600 hover:bg-cyan-500/15 dark:text-cyan-300",
              )}
            >
              {sidebarOpen ? (
                <PanelLeftClose className="h-4 w-4" />
              ) : (
                <PanelLeftOpen className="h-4 w-4" />
              )}
            </button>

            <span className="mx-1 hidden h-6 w-px bg-border/70 sm:block" />

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-sm font-semibold text-foreground">
                  {activeConversation?.title ?? "SmartStock AI"}
                </h1>
                <span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-medium text-cyan-700 dark:text-cyan-300 sm:inline-flex">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-75" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.9)]" />
                  </span>
                  Données en direct
                </span>
              </div>
              <p className="truncate text-[11px] text-muted-foreground">
                Assistant IA · Inventaire &amp; entrepôts
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <ThemeToggle />
            <button
              type="button"
              onClick={handleNewChat}
              title="Nouvelle conversation"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-2.5 text-xs font-medium text-cyan-700 transition-colors hover:bg-cyan-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/40 dark:text-cyan-300 sm:px-3"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden md:inline">Nouvelle conversation</span>
            </button>
            <button
              type="button"
              onClick={() => navigate("/")}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border/70 bg-card/70 px-2.5 text-xs font-medium text-foreground shadow-sm transition-colors hover:border-cyan-500/40 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/40 sm:px-3"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Tableau de bord</span>
            </button>
          </div>
        </header>

        {/* Conversation */}
        <div className="relative z-10 flex min-h-0 flex-1 flex-col">
          <main
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className="flex-1 overflow-y-auto"
          >
            {showHero ? (
              <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col px-4 py-4 sm:px-6">
                <div className="my-auto flex flex-col items-center text-center">
                <div className="relative flex h-24 w-24 items-center justify-center">
                  <span className="pointer-events-none absolute inset-0 animate-ai-breathe rounded-full bg-gradient-to-br from-cyan-500/20 via-indigo-500/10 to-fuchsia-500/20 blur-2xl" />
                  <span className="pointer-events-none absolute inset-1.5 rounded-full border border-cyan-500/15" />
                  <span
                    className="pointer-events-none absolute inset-0 rounded-full border border-dashed border-indigo-500/25"
                    style={{ animation: "ai-spin-slow 26s linear infinite" }}
                  >
                    <span className="absolute left-1/2 top-0 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-300 shadow-[0_0_12px_2px_rgba(34,211,238,0.75)]" />
                  </span>
                  <span className="pointer-events-none absolute inset-4 rounded-full bg-indigo-500/10 blur-md" />
                  <PrismMascot size="xl" active />
                </div>

                <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-cyan-500/25 bg-gradient-to-r from-cyan-500/[0.10] via-indigo-500/[0.08] to-fuchsia-500/[0.10] px-3 py-1 text-[11px] font-medium text-cyan-700 backdrop-blur-sm dark:text-cyan-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  Propulsé par les données SmartStock en direct
                </span>

                <h2 className="mt-3 max-w-2xl text-balance text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-[28px]">
                  {firstName ? `Bonjour ${firstName}, ` : "Bonjour, "}
                  <span className="bg-gradient-to-r from-cyan-500 via-indigo-500 to-fuchsia-500 bg-clip-text text-transparent dark:from-cyan-300 dark:via-indigo-300 dark:to-fuchsia-300">
                    comment puis-je vous aider
                  </span>{" "}
                  ?
                </h2>

                <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted-foreground sm:text-sm">
                  Interrogez vos stocks, dépôts, importations et demandes
                  chantiers. L'assistant analyse les données SmartStock en temps
                  réel et vous répond clairement.
                </p>

                <div className="mt-4 flex w-full items-center gap-3">
                  <span className="h-px flex-1 bg-gradient-to-r from-transparent to-border/70" />
                  <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                    Essayez une question
                  </span>
                  <span className="h-px flex-1 bg-gradient-to-l from-transparent to-border/70" />
                </div>

                <div className="mt-3 grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
                  {STARTER_PROMPTS.map((item, index) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.title}
                        type="button"
                        onClick={() => {
                          if (!isBusy) {
                            nearBottomRef.current = true;
                            void sendMessage(item.prompt);
                          }
                        }}
                        disabled={isBusy}
                        style={{ animationDelay: `${index * 70}ms` }}
                        className="group relative animate-ai-message-in overflow-hidden rounded-2xl border border-border/70 bg-card/70 p-3 text-left shadow-sm backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-cyan-500/40 hover:bg-card hover:shadow-[0_18px_40px_-20px_rgba(99,102,241,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/40 disabled:cursor-not-allowed disabled:opacity-50 sm:p-3.5"
                      >
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-indigo-500/0 blur-2xl transition-all duration-500 group-hover:bg-indigo-500/15"
                        />
                        <span className="relative flex items-start gap-3">
                          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-500/20 bg-gradient-to-br from-cyan-500/15 via-indigo-500/10 to-fuchsia-500/10 text-cyan-600 shadow-sm transition-all duration-300 group-hover:scale-105 group-hover:border-cyan-500/40 dark:text-cyan-300">
                            <Icon className="h-[18px] w-[18px]" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2">
                              <span className="text-sm font-semibold text-foreground">
                                {item.title}
                              </span>
                              <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground/60 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-cyan-500" />
                            </span>
                            <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                              {item.description}
                            </span>
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                </div>
              </div>
            ) : (
              <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-10">
                <div className="mb-6 flex items-center gap-3">
                  <span className="h-px flex-1 bg-gradient-to-r from-transparent to-border/70" />
                  <span className="rounded-full border border-border/60 bg-card/60 px-3 py-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground backdrop-blur-sm">
                    Aujourd'hui
                  </span>
                  <span className="h-px flex-1 bg-gradient-to-l from-transparent to-border/70" />
                </div>

                <div className="space-y-6">
                  {isHistoryLoading ? (
                    <div className="flex animate-ai-message-in items-center justify-center gap-2 py-14 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Chargement de la conversation…
                    </div>
                  ) : (
                    visibleMessages.map((msg, index) => {
                    const isUser = msg.role === "user";
                    const isCopied = copiedId === msg.id;
                    const nextMessage = visibleMessages[index + 1];
                    const canRetry =
                      isUser &&
                      nextMessage?.role === "assistant" &&
                      Boolean(nextMessage.isError) &&
                      index + 2 === visibleMessages.length;

                    if (isUser) {
                      return (
                        <div
                          key={msg.id}
                          className="flex animate-ai-message-in justify-end"
                        >
                          <div className="flex max-w-[88%] flex-col items-end gap-1.5 sm:max-w-[75%]">
                            <div className="whitespace-pre-wrap rounded-2xl rounded-tr-md bg-gradient-to-br from-cyan-600 via-indigo-600 to-violet-600 px-4 py-3 text-sm leading-relaxed text-white shadow-[0_10px_30px_-14px_rgba(79,70,229,0.8)]">
                              {msg.images && msg.images.length > 0 && (
                                <AiMessageImages images={msg.images} />
                              )}
                              {msg.content}
                            </div>
                            <div className="flex items-center gap-1.5 px-1">
                              {canRetry && (
                                <button
                                  type="button"
                                  onClick={() => handleRetryMessage(msg.id)}
                                  disabled={isBusy}
                                  title="Réessayer d'envoyer ce message"
                                  aria-label="Réessayer d'envoyer ce message"
                                  className="inline-flex h-6 w-6 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-cyan-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/40 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:text-cyan-300"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                </button>
                              )}
                              <span className="px-1 text-[11px] text-muted-foreground/80">
                                Vous · {msg.timestamp}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={msg.id}
                        className="group flex animate-ai-message-in items-start gap-3.5"
                      >
                        <div className="relative mt-0.5 shrink-0">
                          <span className="pointer-events-none absolute -inset-1 rounded-full bg-cyan-400/15 blur-md" />
                          <PrismMascot size="sm" active />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="mb-1.5 flex items-center gap-2 px-1">
                            <span className="text-xs font-semibold text-foreground">
                              SmartStock AI
                            </span>
                            <span className="rounded-md border border-indigo-500/25 bg-indigo-500/10 px-1.5 py-px text-[9px] font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-300">
                              IA
                            </span>
                            <span className="text-[11px] text-muted-foreground/80">
                              {msg.timestamp}
                            </span>

                            <button
                              type="button"
                              onClick={() => handleCopy(msg.id, msg.content)}
                              className={cn(
                                "ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition-all hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/40",
                                isCopied
                                  ? "text-cyan-600 dark:text-cyan-300"
                                  : "text-muted-foreground hover:text-foreground",
                                "opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100",
                              )}
                              aria-label="Copier la réponse"
                            >
                              {isCopied ? (
                                <>
                                  <Check className="h-3 w-3" />
                                  Copié
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" />
                                  Copier
                                </>
                              )}
                            </button>
                          </div>

                          <div
                            className={cn(
                              "rounded-2xl rounded-tl-md border px-4 py-3.5 text-sm leading-relaxed shadow-sm backdrop-blur-sm sm:px-5",
                              msg.isError
                                ? "border-destructive/30 bg-destructive/[0.06] text-destructive"
                                : "border-border/60 bg-card/80 text-foreground",
                            )}
                          >
                            {msg.isError && (
                              <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-destructive">
                                <AlertTriangle className="h-3.5 w-3.5" />
                                Une erreur est survenue
                              </div>
                            )}
                            <MarkdownMessage content={msg.content} />
                          </div>
                        </div>
                      </div>
                    );
                  })
                  )}

                  {isActiveLoading && (
                    <ThinkingIndicator feedback={agentFeedback} />
                  )}
                </div>

                <div ref={messagesEndRef} className="h-1" />
              </div>
            )}
          </main>

          {showScrollButton && !showHero && (
            <button
              type="button"
              onClick={scrollToBottom}
              aria-label="Aller au dernier message"
              className="absolute bottom-3 left-1/2 z-20 inline-flex h-9 w-9 -translate-x-1/2 animate-ai-message-in items-center justify-center rounded-full border border-border/70 bg-card/95 text-foreground shadow-lg backdrop-blur transition-all hover:border-cyan-500/40 hover:text-cyan-600 dark:hover:text-cyan-300"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          )}

          {/* Composer */}
          <footer className="relative shrink-0 px-4 pb-3 pt-1.5 sm:px-6 sm:pb-4 lg:px-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 -top-10 h-10 bg-gradient-to-t from-background to-transparent"
            />
            <div className="relative mx-auto w-full max-w-6xl">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-4 -bottom-3 -top-3 rounded-[32px] bg-gradient-to-r from-cyan-500/15 via-indigo-500/10 to-fuchsia-500/15 blur-2xl"
              />
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingImage(true);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                    setIsDraggingImage(false);
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingImage(false);
                  const file = extractDroppedImage(e);
                  if (file) void handleSelectImage(file);
                }}
                className={cn(
                  "relative rounded-[24px] border bg-card/90 shadow-[0_18px_50px_-22px_rgba(15,23,42,0.35)] backdrop-blur-xl transition-all duration-200 focus-within:border-cyan-500/50 focus-within:shadow-[0_18px_50px_-22px_rgba(99,102,241,0.5)] focus-within:ring-4 focus-within:ring-cyan-500/10",
                  isDraggingImage
                    ? "border-cyan-500 ring-4 ring-cyan-500/20"
                    : "border-border/70",
                )}
              >
                <AiAttachmentPreviewStrip
                  file={pendingImage?.file ?? null}
                  previewUrl={pendingImage?.previewUrl ?? null}
                  error={imageError}
                  uploading={isActiveLoading && Boolean(pendingImage)}
                  onRemove={clearPendingImage}
                />
                <div className="flex items-end gap-2 px-4 pb-1.5 pt-2.5 sm:px-5">
                  <AiAttachmentButton
                    disabled={isBusy}
                    onFileSelected={(file) => void handleSelectImage(file)}
                    className="mb-1.5 h-10 w-10 rounded-2xl border border-border/70 bg-background/70 text-muted-foreground hover:border-cyan-500/40 hover:bg-cyan-500/[0.06] hover:text-cyan-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/40 dark:hover:text-cyan-300"
                  />
                  <textarea
                    ref={textareaRef}
                    rows={1}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onPaste={(e) => {
                      const file = extractClipboardImage(e);
                      if (file) {
                        e.preventDefault();
                        void handleSelectImage(file);
                      }
                    }}
                    placeholder="Posez votre question ou joignez une image (capture, photo produit)…"
                    aria-label="Message à envoyer à SmartStock AI"
                    className="max-h-[200px] min-h-[44px] flex-1 resize-none bg-transparent py-1.5 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/80 focus:outline-none sm:text-[15px]"
                  />
                  <button
                    type="button"
                    onClick={handleSend}
                    disabled={(!draft.trim() && !pendingImage) || isBusy}
                    aria-label="Envoyer le message"
                    className="mb-1.5 inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-3 text-sm font-semibold text-white shadow-[0_10px_22px_-10px_rgba(99,102,241,0.9)] transition-all hover:from-cyan-400 hover:to-indigo-400 active:scale-95 disabled:cursor-not-allowed disabled:from-muted disabled:to-muted disabled:text-muted-foreground disabled:shadow-none sm:px-4"
                  >
                    {isActiveLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    <span className="hidden sm:inline">
                      {isActiveLoading ? "Analyse…" : "Envoyer"}
                    </span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border/50 px-4 pb-2.5 pt-2.5 sm:px-5">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-70" />
                        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.9)]" />
                      </span>
                      {isActiveLoading
                        ? "Analyse des données SmartStock en cours…"
                        : "Connecté aux données SmartStock"}
                    </div>

                    <span
                      aria-hidden="true"
                      className="hidden h-3.5 w-px bg-border/70 sm:block"
                    />

                    <Select
                      value={agentMode}
                      onValueChange={(value) =>
                        setAgentMode(value as AgentMode)
                      }
                      disabled={isActiveLoading}
                    >
                      <SelectTrigger
                        aria-label="Mode de l'agent"
                        className="h-7 w-auto gap-1.5 rounded-lg border-border/70 bg-background/70 px-2 text-[11px] font-medium text-foreground shadow-none transition-colors hover:border-cyan-500/40 hover:bg-cyan-500/[0.06] focus:ring-2 focus:ring-cyan-500/30 focus:ring-offset-0 data-[state=open]:border-cyan-500/50 data-[state=open]:ring-2 data-[state=open]:ring-cyan-500/20 disabled:cursor-not-allowed disabled:opacity-50 [&>svg]:h-3.5 [&>svg]:w-3.5 [&>svg]:opacity-55"
                      >
                        <div className="flex items-center gap-1.5 whitespace-nowrap">
                          {(() => {
                            const selected =
                              AGENT_MODES.find(
                                (mode) => mode.value === agentMode,
                              ) ?? AGENT_MODES[1];
                            const SelectedIcon = selected.icon;
                            return (
                              <>
                                <SelectedIcon
                                  className={cn(
                                    "h-3.5 w-3.5 shrink-0",
                                    selected.iconClass,
                                  )}
                                />
                                <span>{selected.label}</span>
                              </>
                            );
                          })()}
                        </div>
                      </SelectTrigger>

                      <SelectContent
                        position="popper"
                        side="top"
                        align="start"
                        sideOffset={8}
                        className="w-[280px] overflow-hidden rounded-2xl border-border/70 bg-popover/95 p-1.5 shadow-[0_22px_55px_-18px_rgba(15,23,42,0.45)] backdrop-blur-xl"
                      >
                        {AGENT_MODES.map((mode) => {
                          const ModeIcon = mode.icon;
                          const isSelected = mode.value === agentMode;
                          return (
                            <SelectItem
                              key={mode.value}
                              value={mode.value}
                              textValue={mode.label}
                              className={cn(
                                "cursor-pointer rounded-xl py-2.5 pl-8 pr-2.5 transition-colors focus:bg-indigo-500/[0.08] focus:text-foreground data-[state=checked]:bg-indigo-500/[0.08]",
                                isSelected && "text-foreground",
                              )}
                            >
                              <span className="flex w-full items-start gap-2.5">
                                <ModeIcon
                                  className={cn(
                                    "mt-0.5 h-4 w-4 shrink-0",
                                    mode.iconClass,
                                  )}
                                />
                                <span className="flex min-w-0 flex-col gap-1">
                                  <span className="text-xs font-semibold leading-none text-foreground">
                                    {mode.label}
                                  </span>
                                  <span className="whitespace-normal text-[11px] font-normal leading-snug text-muted-foreground">
                                    {mode.description}
                                  </span>
                                </span>
                              </span>
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="hidden items-center gap-1.5 text-[11px] text-muted-foreground sm:flex">
                    <kbd className="rounded-md border border-border/70 bg-muted/60 px-1.5 py-0.5 font-sans text-[10px] font-medium">
                      Entrée
                    </kbd>
                    <span>envoyer</span>
                    <span className="text-border">·</span>
                    <kbd className="rounded-md border border-border/70 bg-muted/60 px-1.5 py-0.5 font-sans text-[10px] font-medium">
                      Maj + Entrée
                    </kbd>
                    <span>nouvelle ligne</span>
                  </div>
                </div>
              </div>

              <p className="mt-2 text-center text-[11px] text-muted-foreground/80">
                SmartStock AI peut faire des erreurs. Vérifiez les informations
                critiques avant toute décision.
              </p>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
