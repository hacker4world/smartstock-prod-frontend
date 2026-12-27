import { FormEvent, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Maximize2, RotateCcw, Send, Sparkles, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAiAgentStore } from "@/store/aiAgentStore";
import {
  AGENT_FEEDBACK_FALLBACK,
  getLatestAgentFeedbackMessage,
} from "./AgentFeedbackSteps";
import {
  AiAttachmentButton,
  AiAttachmentPreviewStrip,
  AiMessageImages,
  downscaleAiImageIfNeeded,
  extractClipboardImage,
  extractDroppedImage,
  validateAiImageFile,
} from "./AiImageAttachments";
import { MarkdownMessage } from "./MarkdownMessage";

const QUICK_PROMPTS = [
  {
    label: "Alertes de stock",
    prompt: "Quels produits sont actuellement en dessous du stock minimum ?",
  },
  {
    label: "Importations en attente",
    prompt: "Résume les importations en attente et leur valeur totale.",
  },
  {
    label: "Synthèse des dépôts",
    prompt:
      "Donne-moi une vue d'ensemble du stock par dépôt, en incluant les produits faibles ou en rupture.",
  },
];

interface PrismMascotProps {
  size?: "sm" | "lg" | "xl";
  active?: boolean;
}

const SPARKLE_PATH =
  "M12 0c.7 6.6 4.8 10.7 12 12-7.2 1.3-11.3 5.4-12 12-.7-6.6-4.8-10.7-12-12C7.2 10.7 11.3 6.6 12 0Z";

/**
 * SmartStock AI mascot: a faceted glass prism with a cyan → indigo → violet
 * gradient, glowing cyan eyes, a 3D orbital energy ring that wraps in front
 * of and behind the crystal, and twinkling sparkles. Sizes: "lg" for the
 * floating action button, "xl" for the assistant hero, "sm" for chat avatars.
 */
export function PrismMascot({ size = "lg", active = false }: PrismMascotProps) {
  const isXl = size === "xl";
  const isLarge = size === "lg" || isXl;

  return (
    <span
      aria-hidden="true"
      data-active={active || undefined}
      data-size={size}
      className={cn(
        "ai-prism relative inline-flex shrink-0 select-none items-center justify-center",
        isXl ? "h-[92px] w-[92px]" : isLarge ? "h-[60px] w-[60px]" : "h-8 w-8",
      )}
    >
      {/* Breathing aurora halo */}
      <span
        className={cn(
          "ai-prism-halo pointer-events-none absolute rounded-full",
          isXl ? "-inset-3" : isLarge ? "-inset-2.5" : "-inset-1.5",
        )}
      />

      {/* Orbital ring — back half (behind the crystal) */}
      {isLarge && (
        <span className="ai-prism-orbit pointer-events-none absolute inset-0 z-[1]">
          <span className="ai-prism-ring-back" />
        </span>
      )}

      {/* Faceted crystal core */}
      <span
        className={cn(
          "ai-prism-gem relative z-10",
          isXl ? "h-[58px] w-[58px]" : isLarge ? "h-[38px] w-[38px]" : "h-5 w-5",
        )}
      >
        <span className="ai-prism-facet-light pointer-events-none absolute inset-0" />
        <span className="ai-prism-facet-dark pointer-events-none absolute inset-0" />
        <span className="ai-prism-facet-shine pointer-events-none absolute inset-0" />
        <span className="ai-prism-core pointer-events-none absolute left-1/2 top-1/2" />
        {isLarge && (
          <span className="ai-prism-sheen pointer-events-none absolute inset-0" />
        )}
      </span>

      {/* Orbital ring — front arc (in front of the crystal) for a 3D wrap */}
      {isLarge && (
        <span className="ai-prism-orbit pointer-events-none absolute inset-0 z-20">
          <span className="ai-prism-ring-front" />
        </span>
      )}

      {/* Glowing LED eyes */}
      <span
        className={cn(
          "absolute left-1/2 top-1/2 z-30 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center",
          isXl ? "gap-3" : isLarge ? "gap-2" : "gap-1.5",
        )}
      >
        {[0, 1].map((eyeIdx) => (
          <span
            key={eyeIdx}
            className={cn(
              "ai-prism-eye block shrink-0",
              isXl
                ? "h-[15px] w-[6px]"
                : isLarge
                  ? "h-[10px] w-[4px]"
                  : "h-[6px] w-[2.5px]",
            )}
            style={eyeIdx === 1 ? { animationDelay: "0.04s" } : undefined}
          />
        ))}
      </span>

      {/* Twinkling four-point sparkles */}
      {isLarge && (
        <>
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            className={cn(
              "ai-prism-sparkle pointer-events-none absolute z-30 text-cyan-100",
              isXl
                ? "-right-0.5 top-0 h-4 w-4"
                : "-right-0.5 top-0.5 h-3 w-3",
            )}
          >
            <path d={SPARKLE_PATH} />
          </svg>
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            className={cn(
              "ai-prism-sparkle ai-prism-sparkle-delayed pointer-events-none absolute z-30 text-fuchsia-200",
              isXl ? "bottom-0.5 left-0 h-2.5 w-2.5" : "bottom-1 left-0.5 h-2 w-2",
            )}
          >
            <path d={SPARKLE_PATH} />
          </svg>
        </>
      )}
    </span>
  );
}

/**
 * Persistent floating AI agent orb and chat window rendered across all
 * dashboard pages.
 */
export function AiAgentWidget() {
  const navigate = useNavigate();
  const {
    isOpen,
    loadingConversationIds,
    loadingHistoryIds,
    agentFeedbackByConversation,
    conversations,
    activeConversationId,
    toggleOpen,
    setOpen,
    sendMessage,
    retryMessage,
    resetChat,
  } = useAiAgentStore();
  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) ?? conversations[0];
  const messages = activeConversation?.messages ?? [];
  const isLoading = Boolean(
    loadingConversationIds[activeConversation?.id ?? activeConversationId],
  );
  const isHistoryLoading = Boolean(
    loadingHistoryIds[activeConversation?.id ?? activeConversationId],
  );
  const agentFeedback = agentFeedbackByConversation[activeConversation?.id ?? activeConversationId];
  const loadingFeedback = isLoading
    ? getLatestAgentFeedbackMessage(agentFeedback)
    : AGENT_FEEDBACK_FALLBACK;
  const isBusy = isLoading || isHistoryLoading;

  const [input, setInput] = useState("");
  const [pendingImage, setPendingImage] = useState<{
    file: File;
    previewUrl: string;
  } | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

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

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [isOpen, messages, isLoading, loadingFeedback]);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if ((!input.trim() && !pendingImage) || isBusy) return;
    const files = pendingImage ? [pendingImage.file] : undefined;
    void sendMessage(input, files);
    setInput("");
    clearPendingImage();
  };

  const handleOpenFullPage = () => {
    setOpen(false);
    navigate("/ai-assistant");
  };

  return (
    <>
      {/* Larger Floating Chat Window */}
      {isOpen && (
        <section
          aria-label="Assistant IA SmartStock"
          className={cn(
            "fixed bottom-24 right-5 sm:right-6 z-50 flex flex-col overflow-hidden",
            "w-[calc(100vw-2.5rem)] sm:w-[410px] h-[540px] max-h-[calc(100vh-7.5rem)]",
            "rounded-2xl border border-border bg-card/95 backdrop-blur-xl shadow-2xl",
            "animate-fade-in",
          )}
        >
          {/* Header */}
          <header className="flex items-center justify-between border-b border-border bg-gradient-to-r from-emerald-950/40 via-card to-card px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="relative">
                <PrismMascot size="sm" active />
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-emerald-400" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="text-sm font-semibold leading-none text-foreground">
                    SmartStock AI
                  </h2>
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-500">
                    <Sparkles className="h-2.5 w-2.5" />
                    En direct
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Assistant inventaire &amp; entrepôts
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleOpenFullPage}
                title="Ouvrir la page de discussion"
                aria-label="Ouvrir la page de discussion"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={resetChat}
                title="Réinitialiser la discussion"
                aria-label="Réinitialiser la discussion"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Fermer la discussion"
                aria-label="Fermer la discussion"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
            {isHistoryLoading && (
              <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-emerald-500" />
                Chargement de la conversation…
              </div>
            )}
            {!isHistoryLoading && messages.length === 0 && (
              <div className="flex items-center justify-center py-8 text-xs text-muted-foreground">
                Posez une question pour démarrer la conversation.
              </div>
            )}
            {messages.map((msg, index) => {
              const isUser = msg.role === "user";
              const nextMessage = messages[index + 1];
              const canRetry =
                isUser &&
                nextMessage?.role === "assistant" &&
                Boolean(nextMessage.isError) &&
                index + 2 === messages.length;
              return (
                <div
                  key={msg.id}
                  className={cn(
                    "flex flex-col gap-1",
                    isUser ? "items-end" : "items-start",
                  )}
                >
                  <div
                    className={cn(
                      "min-w-0 max-w-[88%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed shadow-sm",
                      isUser
                        ? "whitespace-pre-wrap rounded-br-sm bg-emerald-700 text-white"
                        : msg.isError
                          ? "rounded-bl-sm border border-destructive/40 bg-destructive/10 text-destructive"
                          : "rounded-bl-sm border border-border/70 bg-muted/70 text-foreground",
                    )}
                  >
                    {isUser ? (
                      <>
                        {msg.images && msg.images.length > 0 && (
                          <AiMessageImages images={msg.images} compact />
                        )}
                        {msg.content}
                      </>
                    ) : (
                      <MarkdownMessage content={msg.content} />
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 px-1">
                    {canRetry && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!isBusy) void retryMessage(msg.id);
                        }}
                        disabled={isBusy}
                        title="Réessayer d'envoyer ce message"
                        aria-label="Réessayer d'envoyer ce message"
                        className="inline-flex h-5 w-5 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-emerald-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:text-emerald-400"
                      >
                        <RotateCcw className="h-3 w-3" />
                      </button>
                    )}
                    <span className="text-[10px] text-muted-foreground">
                      {msg.timestamp}
                    </span>
                  </div>
                </div>
              );
            })}

            {isLoading && (
              <div className="flex items-start">
                <div className="flex max-w-[88%] items-center gap-2 rounded-2xl rounded-bl-sm border border-border/70 bg-muted/70 px-3.5 py-2.5">
                  <span className="flex shrink-0 items-center gap-1">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500 [animation-delay:-0.2s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500 [animation-delay:-0.1s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500" />
                  </span>
                  <span className="ai-text-shimmer text-[11px] font-medium leading-snug">
                    {loadingFeedback}
                  </span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompt Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto border-t border-border/60 bg-muted/30 px-3 py-2">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt.label}
                type="button"
                disabled={isBusy}
                onClick={() => {
                  if (!isBusy) void sendMessage(prompt.prompt);
                }}
                className="shrink-0 rounded-full border border-border bg-background/80 px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-emerald-600/50 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
              >
                {prompt.label}
              </button>
            ))}
          </div>

          {/* Input Footer */}
          <form
            onSubmit={handleSubmit}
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
            className="border-t border-border bg-card px-3 py-2.5"
          >
            <AiAttachmentPreviewStrip
              file={pendingImage?.file ?? null}
              previewUrl={pendingImage?.previewUrl ?? null}
              error={imageError}
              uploading={isLoading && Boolean(pendingImage)}
              onRemove={clearPendingImage}
              compact
            />
            <div
              className={cn(
                "mt-1 flex items-center gap-1.5 rounded-xl border bg-background/80 px-2 py-1.5 focus-within:ring-2 focus-within:ring-emerald-600/40",
                isDraggingImage
                  ? "border-emerald-500 ring-2 ring-emerald-500/30"
                  : "border-input",
              )}
            >
              <AiAttachmentButton
                disabled={isBusy}
                onFileSelected={(file) => void handleSelectImage(file)}
                className="h-7 w-7 rounded-lg text-muted-foreground hover:bg-muted hover:text-emerald-600 dark:hover:text-emerald-400"
                iconClassName="h-3.5 w-3.5"
              />
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onPaste={(e) => {
                  const file = extractClipboardImage(e);
                  if (file) {
                    e.preventDefault();
                    void handleSelectImage(file);
                  }
                }}
                placeholder="Demandez à SmartStock AI…"
                className="flex-1 bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              <button
                type="submit"
                disabled={(!input.trim() && !pendingImage) || isBusy}
                aria-label="Envoyer le message"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-700 text-white transition-colors hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-1.5 text-center text-[10px] text-muted-foreground">
              {isHistoryLoading
                ? "Chargement de la conversation…"
                : isLoading
                  ? "Analyse des données SmartStock en cours…"
                  : "Connecté à SmartStock • Données en direct"}
            </p>
          </form>
        </section>
      )}

      {/* Floating black glowing 3D orb action button */}
      <button
        type="button"
        onClick={toggleOpen}
        aria-label={isOpen ? "Fermer l'assistant IA" : "Ouvrir l'assistant IA"}
        aria-expanded={isOpen}
        className={cn(
          "group fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-50 rounded-full p-0",
          "transition-transform duration-200 hover:scale-105 active:scale-95",
          "focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        )}
      >
        {/* Outer ambient glow */}
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute -inset-2.5 rounded-full bg-emerald-400/30 blur-xl transition-all duration-300",
            isOpen
              ? "opacity-100"
              : "opacity-70 group-hover:opacity-100 group-hover:bg-emerald-400/40",
          )}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-0.5 rounded-full bg-gradient-to-br from-emerald-300/40 via-cyan-400/20 to-transparent opacity-80 blur-[3px]"
        />

        {/* 3D black orb */}
        <span
          aria-hidden="true"
          className={cn(
            "relative flex h-14 w-14 items-center justify-center rounded-full",
            "bg-[radial-gradient(circle_at_32%_26%,#4a4a4a_0%,#1c1c1e_28%,#070708_58%,#000_82%)]",
            "shadow-[inset_0_2px_3px_rgba(255,255,255,0.28),inset_0_-8px_14px_rgba(0,0,0,0.9),inset_0_0_0_1px_rgba(255,255,255,0.08),0_8px_24px_-6px_rgba(0,0,0,0.85),0_0_22px_-2px_rgba(16,185,129,0.55)]",
            "transition-shadow duration-300 group-hover:shadow-[inset_0_2px_3px_rgba(255,255,255,0.34),inset_0_-8px_14px_rgba(0,0,0,0.9),inset_0_0_0_1px_rgba(255,255,255,0.12),0_8px_26px_-6px_rgba(0,0,0,0.9),0_0_30px_0px_rgba(16,185,129,0.7)]",
            isOpen && "ring-2 ring-emerald-400/60",
          )}
        >
          {/* Glass specular highlight */}
          <span className="pointer-events-none absolute left-[18%] top-[10%] h-[34%] w-[46%] -rotate-[18deg] rounded-full bg-gradient-to-b from-white/35 via-white/10 to-transparent blur-[2px]" />
          {/* Rim light at bottom */}
          <span className="pointer-events-none absolute inset-x-2.5 bottom-1 h-1.5 rounded-full bg-emerald-400/25 blur-md" />

          <span className="relative z-10 flex scale-[0.58] items-center justify-center [&_.ai-prism-halo]:hidden">
            <PrismMascot size="lg" active={isOpen} />
          </span>
        </span>
      </button>
    </>
  );
}
