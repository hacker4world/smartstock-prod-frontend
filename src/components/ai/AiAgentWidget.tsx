import { FormEvent, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Maximize2, RotateCcw, Send, Sparkles, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAiAgentStore } from "@/store/aiAgentStore";
import { MarkdownMessage } from "./MarkdownMessage";

const QUICK_PROMPTS = [
  {
    label: "Low stock alerts",
    prompt: "Which products are below minimum stock right now?",
  },
  {
    label: "Pending imports",
    prompt: "Summarize the pending imports and their total value.",
  },
  {
    label: "Warehouse summary",
    prompt:
      "Give me a stock overview by warehouse, including low or out-of-stock products.",
  },
];

interface DarkGreenOrbProps {
  size?: "sm" | "lg";
  active?: boolean;
}

/**
 * 3D dark-green orb with two expressive eyes, rendered at full size for the
 * floating action button and mini size for the chat header avatar.
 */
export function DarkGreenOrb({ size = "lg", active = false }: DarkGreenOrbProps) {
  const isLarge = size === "lg";

  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-flex items-center justify-center rounded-full select-none border border-emerald-400/60",
        isLarge ? "h-[60px] w-[60px]" : "h-8 w-8",
      )}
      style={{
        background:
          "radial-gradient(circle at 32% 28%, #072917 0%, #02120a 38%, #010704 74%, #052e16 92%, #16a34a 100%)",
        boxShadow: isLarge
          ? active
            ? "0 0 24px rgba(34, 197, 94, 0.65), 0 0 44px rgba(16, 185, 129, 0.3), 0 12px 24px -6px rgba(0, 0, 0, 0.9), inset 0 0 14px rgba(34, 197, 94, 0.7), inset 0 2px 4px rgba(134, 239, 172, 0.4), inset 0 -8px 16px rgba(0, 0, 0, 0.95)"
            : "0 0 18px rgba(34, 197, 94, 0.45), 0 0 34px rgba(16, 185, 129, 0.2), 0 12px 24px -6px rgba(0, 0, 0, 0.9), inset 0 0 12px rgba(34, 197, 94, 0.55), inset 0 2px 4px rgba(134, 239, 172, 0.35), inset 0 -8px 16px rgba(0, 0, 0, 0.95)"
          : "0 0 10px rgba(34, 197, 94, 0.45), inset 0 0 7px rgba(34, 197, 94, 0.55), inset 0 -4px 6px rgba(0, 0, 0, 0.9)",
      }}
    >
      {/* Subtle 3D dark-glass specular highlight */}
      <span
        className={cn(
          "pointer-events-none absolute rounded-full bg-emerald-200/15 blur-[1px]",
          isLarge
            ? "left-3 top-2 h-3 w-5 -rotate-25"
            : "left-1.5 top-1 h-1.5 w-2.5 -rotate-25",
        )}
      />

      {/* Two thick neon-green tech line eyes */}
      <span
        className={cn(
          "relative z-10 flex items-center justify-center",
          isLarge ? "gap-3" : "gap-1.5",
        )}
      >
        {[0, 1].map((eyeIdx) => (
          <span
            key={eyeIdx}
            className={cn(
              "animate-ai-orb-blink rounded-[2px] bg-[#4ade80]",
              isLarge ? "h-3.5 w-[5px]" : "h-2 w-[3px]",
            )}
            style={{
              boxShadow: isLarge
                ? "0 0 8px #4ade80, 0 0 16px rgba(34, 197, 94, 0.85)"
                : "0 0 5px #4ade80, 0 0 10px rgba(34, 197, 94, 0.8)",
            }}
          />
        ))}
      </span>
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
    conversations,
    activeConversationId,
    toggleOpen,
    setOpen,
    sendMessage,
    resetChat,
  } = useAiAgentStore();
  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) ?? conversations[0];
  const messages = activeConversation?.messages ?? [];
  const isLoading = Boolean(
    loadingConversationIds[activeConversation?.id ?? activeConversationId],
  );

  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [isOpen, messages, isLoading]);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    void sendMessage(input);
    setInput("");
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
          aria-label="SmartStock AI Assistant"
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
                <DarkGreenOrb size="sm" active />
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-emerald-400" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="text-sm font-semibold leading-none text-foreground">
                    SmartStock AI
                  </h2>
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-500">
                    <Sparkles className="h-2.5 w-2.5" />
                    Live
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Inventory &amp; warehouse assistant
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleOpenFullPage}
                title="Open full chat page"
                aria-label="Open full chat page"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={resetChat}
                title="Reset chat"
                aria-label="Reset chat"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Close chat"
                aria-label="Close chat"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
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
                      msg.content
                    ) : (
                      <MarkdownMessage content={msg.content} />
                    )}
                  </div>
                  <span className="px-1 text-[10px] text-muted-foreground">
                    {msg.timestamp}
                  </span>
                </div>
              );
            })}

            {isLoading && (
              <div className="flex items-start">
                <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm border border-border/70 bg-muted/70 px-3.5 py-2.5">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500 [animation-delay:-0.2s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500 [animation-delay:-0.1s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500" />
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
                disabled={isLoading}
                onClick={() => {
                  if (!isLoading) void sendMessage(prompt.prompt);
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
            className="border-t border-border bg-card px-3 py-2.5"
          >
            <div className="flex items-center gap-2 rounded-xl border border-input bg-background/80 px-3 py-1.5 focus-within:ring-2 focus-within:ring-emerald-600/40">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask SmartStock AI..."
                className="flex-1 bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                aria-label="Send message"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-700 text-white transition-colors hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-1.5 text-center text-[10px] text-muted-foreground">
              {isLoading
                ? "Analyzing live SmartStock data..."
                : "Connected to SmartStock • Read-only live data"}
            </p>
          </form>
        </section>
      )}

      {/* Floating 3D Dark-Green Orb Action Button */}
      <button
        type="button"
        onClick={toggleOpen}
        aria-label={isOpen ? "Close AI assistant" : "Open AI assistant"}
        aria-expanded={isOpen}
        className={cn(
          "group fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-50 rounded-full p-0",
          "transition-transform duration-200 hover:scale-105 active:scale-95",
          "focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        )}
      >
        {/* Subtle ambient outer halo */}
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute -inset-1 rounded-full bg-emerald-500/20 blur-md transition-opacity duration-300",
            isOpen ? "opacity-100" : "opacity-50 group-hover:opacity-90",
          )}
        />
        <DarkGreenOrb size="lg" active={isOpen} />
      </button>
    </>
  );
}
