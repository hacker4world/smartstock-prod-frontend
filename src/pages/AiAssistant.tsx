import { KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  Building2,
  Check,
  Copy,
  Loader2,
  MessageSquare,
  PackageSearch,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Send,
  Sparkles,
  Trash2,
  Truck,
} from "lucide-react";
import { DarkGreenOrb } from "@/components/ai/AiAgentWidget";
import { MarkdownMessage } from "@/components/ai/MarkdownMessage";
import { cn } from "@/lib/utils";
import { useAiAgentStore } from "@/store/aiAgentStore";

const SIDEBAR_STORAGE_KEY = "smartstock-ai-sidebar-open";

const STARTER_PROMPTS = [
  {
    title: "Low stock alerts",
    description: "Check items approaching minimum warehouse thresholds",
    prompt:
      "Which products are below minimum stock right now? List them with their stock and minimum stock.",
    icon: PackageSearch,
  },
  {
    title: "Pending imports",
    description: "Review incoming shipments awaiting confirmation",
    prompt:
      "Summarize the pending imports, including counts, products, and total value.",
    icon: Truck,
  },
  {
    title: "Site material requests",
    description: "See pending requests from construction sites",
    prompt:
      "Summarize pending product requests from construction sites and which ones are not confirmed yet.",
    icon: Building2,
  },
  {
    title: "Warehouse stock overview",
    description: "Get a quick breakdown of stock across warehouses",
    prompt:
      "Give me a warehouse stock overview: which warehouses hold the most stock and which products are low or out of stock?",
    icon: BarChart3,
  },
];

export function AiAssistant() {
  const navigate = useNavigate();
  const {
    conversations,
    activeConversationId,
    loadingConversationIds,
    selectConversation,
    createNewConversation,
    deleteConversation,
    sendMessage,
  } = useAiAgentStore();

  const [sidebarOpen, setSidebarOpen] = useState(() => {
    if (typeof window === "undefined") return true;
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) !== "collapsed";
  });
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) ?? conversations[0];
  const messages = activeConversation?.messages ?? [];
  const isActiveLoading = Boolean(
    loadingConversationIds[activeConversation?.id ?? activeConversationId],
  );

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.content.toLowerCase().includes(q)),
    );
  }, [conversations, searchQuery]);

  useEffect(() => {
    window.localStorage.setItem(
      SIDEBAR_STORAGE_KEY,
      sidebarOpen ? "open" : "collapsed",
    );
  }, [sidebarOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, isActiveLoading, activeConversationId]);

  const handleCollapseSidebar = () => {
    setSidebarOpen(false);
    setMobileSidebarOpen(false);
  };

  const handleSend = () => {
    if (!draft.trim() || isActiveLoading) return;
    void sendMessage(draft);
    setDraft("");
    textareaRef.current?.focus();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isActiveLoading) handleSend();
    }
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
    setMobileSidebarOpen(false);
    textareaRef.current?.focus();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-sidebar/95 text-sidebar-foreground backdrop-blur-xl">
      {/* Brand Header */}
      <div className="flex items-center gap-3 border-b border-sidebar-border/80 px-4 py-4">
        <DarkGreenOrb size="sm" active />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-sm font-semibold tracking-tight text-foreground">
              SmartStock AI
            </p>
            <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-400">
              Live
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Inventory Intelligence
          </p>
        </div>
        <button
          type="button"
          onClick={handleCollapseSidebar}
          title="Collapse sidebar"
          aria-label="Collapse conversations sidebar"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
        >
          <PanelLeftClose className="h-4 w-4" />
        </button>
      </div>

      {/* Primary New Chat CTA + Search */}
      <div className="space-y-2.5 px-3 pt-3.5 pb-2">
        <button
          type="button"
          onClick={handleNewChat}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-700 to-emerald-600 px-3 py-2.5 text-xs font-semibold text-white shadow-[0_6px_20px_-6px_rgba(16,185,129,0.55)] transition-all hover:from-emerald-600 hover:to-emerald-500 active:scale-[0.99]"
        >
          <Plus className="h-4 w-4" />
          New Conversation
        </button>

        <div className="flex items-center gap-2 rounded-xl border border-sidebar-border bg-background/50 px-3 py-2 transition-colors focus-within:border-emerald-500/50 focus-within:bg-background/80">
          <Search className="h-3.5 w-3.5 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search history..."
            className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
        </div>
      </div>

      {/* Past Conversations List */}
      <div className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        <div className="flex items-center justify-between px-2 pb-1.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Recent Chats
          </p>
          <span className="text-[10px] text-muted-foreground">
            {filteredConversations.length}
          </span>
        </div>

        {filteredConversations.length === 0 ? (
          <p className="px-2 py-8 text-center text-xs text-muted-foreground">
            No matching conversations.
          </p>
        ) : (
          filteredConversations.map((conv) => {
            const isActive = conv.id === activeConversation?.id;
            const lastMsg = conv.messages[conv.messages.length - 1];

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
                  "group relative flex cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2.5 transition-all",
                  isActive
                    ? "border-emerald-500/35 bg-emerald-500/10 text-foreground shadow-sm"
                    : "border-transparent hover:bg-sidebar-accent/70 hover:text-foreground",
                )}
              >
                {isActive && (
                  <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-emerald-400" />
                )}

                <MessageSquare
                  className={cn(
                    "mt-0.5 h-3.5 w-3.5 shrink-0",
                    isActive ? "text-emerald-400" : "text-muted-foreground",
                  )}
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-medium">{conv.title}</p>
                    <span className="shrink-0 text-[10px] text-muted-foreground">
                      {conv.updatedAt}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                    {lastMsg ? lastMsg.content : "Start a new prompt..."}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteConversation(conv.id);
                  }}
                  title="Delete conversation"
                  aria-label={`Delete ${conv.title}`}
                  className="hidden h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive group-hover:inline-flex"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Sidebar Footer */}
      <div className="border-t border-sidebar-border/80 p-3">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-sidebar-border bg-background/60 px-3 py-2.5 text-xs font-medium text-foreground transition-all hover:border-emerald-500/40 hover:bg-sidebar-accent"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Return to Dashboard
        </button>
      </div>
    </div>
  );

  return (
    <div className="relative flex h-screen w-screen overflow-hidden bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:block shrink-0 border-r border-border/80 transition-all duration-300 overflow-hidden",
          sidebarOpen ? "w-72" : "w-0 border-r-0",
        )}
      >
        <div className="h-full w-72">{sidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 border-r border-border shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Chat Workspace */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* Ambient radial emerald glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-72"
          style={{
            background:
              "radial-gradient(ellipse 65% 55% at 50% 0%, rgba(16, 185, 129, 0.11), transparent 72%)",
          }}
        />

        {/* Top Bar */}
        <header className="relative z-10 flex h-14 shrink-0 items-center justify-between border-b border-border/70 bg-background/70 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open conversations sidebar"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:hidden"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              title={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
              aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
              className={cn(
                "hidden h-8 w-8 items-center justify-center rounded-lg transition-colors lg:inline-flex",
                sidebarOpen
                  ? "text-muted-foreground hover:bg-muted hover:text-foreground"
                  : "border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20",
              )}
            >
              {sidebarOpen ? (
                <PanelLeftClose className="h-4 w-4" />
              ) : (
                <PanelLeftOpen className="h-4 w-4" />
              )}
            </button>

            <h1 className="truncate text-sm font-semibold text-foreground">
              {activeConversation?.title ?? "SmartStock AI"}
            </h1>
            <span className="hidden items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-400 sm:inline-flex">
              <Sparkles className="h-3 w-3" />
              Live Data
            </span>
          </div>

          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border/80 bg-card/80 px-3 py-1.5 text-xs font-medium text-foreground shadow-sm transition-colors hover:border-emerald-500/40 hover:bg-muted"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Dashboard</span>
          </button>
        </header>

        {/* Messages Area */}
        <main className="relative z-10 flex-1 overflow-y-auto">
          <div className="mx-auto flex min-h-full w-full max-w-5xl flex-col px-4 py-8 sm:px-6 lg:px-8 2xl:max-w-6xl">
            {messages.length === 0 ? (
              <div className="my-auto flex flex-col items-center py-6 text-center">
                <div className="relative">
                  <div className="pointer-events-none absolute -inset-4 rounded-full bg-emerald-500/15 blur-xl" />
                  <DarkGreenOrb size="lg" active />
                </div>

                <h2 className="mt-6 text-2xl font-semibold tracking-tight text-foreground">
                  How can I help with SmartStock today?
                </h2>
                <p className="mt-2 max-w-xl text-xs leading-relaxed text-muted-foreground">
                  Ask about stock levels, warehouses, product movement history,
                  or operations reports. The assistant reads live SmartStock
                  data and answers in Markdown.
                </p>

                <div className="mt-8 grid w-full max-w-3xl grid-cols-1 gap-3 sm:grid-cols-2">
                  {STARTER_PROMPTS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.title}
                        type="button"
                        onClick={() => {
                          if (!isActiveLoading) void sendMessage(item.prompt);
                        }}
                        disabled={isActiveLoading}
                        className="group flex items-start gap-3 rounded-2xl border border-border/80 bg-card/75 p-4 text-left backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-500/45 hover:bg-card hover:shadow-[0_10px_30px_-12px_rgba(16,185,129,0.25)] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-400 transition-colors group-hover:bg-emerald-500/20">
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-foreground">
                              {item.title}
                            </p>
                            <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                          </div>
                          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                            {item.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {messages.map((msg) => {
                  const isUser = msg.role === "user";
                  const isCopied = copiedId === msg.id;

                  return (
                    <div
                      key={msg.id}
                      className={cn(
                        "group flex items-start gap-3.5",
                        isUser ? "justify-end" : "justify-start",
                      )}
                    >
                      {!isUser && (
                        <div className="mt-1 shrink-0">
                          <DarkGreenOrb size="sm" active />
                        </div>
                      )}

                      <div
                        className={cn(
                          "flex min-w-0 flex-col gap-1.5",
                          isUser ? "max-w-[82%] items-end" : "max-w-[88%] items-start",
                        )}
                      >
                        <div className="flex items-center gap-2 px-1">
                          <span className="text-[11px] font-medium text-muted-foreground">
                            {isUser ? "You" : "SmartStock AI"}
                          </span>
                          <span className="text-[10px] text-muted-foreground/70">
                            {msg.timestamp}
                          </span>
                        </div>

                        <div
                          className={cn(
                            "min-w-0 max-w-full rounded-2xl px-4 py-3 text-sm leading-relaxed",
                            isUser
                              ? "whitespace-pre-wrap rounded-tr-sm bg-gradient-to-br from-emerald-700 to-emerald-800 text-white shadow-md"
                              : msg.isError
                                ? "rounded-tl-sm border border-destructive/40 bg-destructive/10 text-destructive shadow-sm"
                                : "rounded-tl-sm border border-border/80 bg-card/85 text-foreground shadow-sm backdrop-blur-sm",
                          )}
                        >
                          {isUser ? (
                            msg.content
                          ) : (
                            <MarkdownMessage content={msg.content} />
                          )}
                        </div>

                        {!isUser && (
                          <button
                            type="button"
                            onClick={() => handleCopy(msg.id, msg.content)}
                            className="inline-flex items-center gap-1 px-1 text-[10px] text-muted-foreground opacity-0 transition-opacity hover:text-foreground group-hover:opacity-100"
                          >
                            {isCopied ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-400" />
                                <span className="text-emerald-400">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}

                {isActiveLoading && (
                  <div className="flex items-start gap-3.5">
                    <div className="mt-1 shrink-0">
                      <DarkGreenOrb size="sm" active />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <span className="px-1 text-[11px] font-medium text-muted-foreground">
                        SmartStock AI
                      </span>
                      <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-sm border border-border/80 bg-card/85 px-4 py-3.5 shadow-sm">
                        <span className="h-2 w-2 animate-bounce rounded-full bg-emerald-400 [animation-delay:-0.2s]" />
                        <span className="h-2 w-2 animate-bounce rounded-full bg-emerald-400 [animation-delay:-0.1s]" />
                        <span className="h-2 w-2 animate-bounce rounded-full bg-emerald-400" />
                      </div>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            )}
          </div>
        </main>

        {/* Message Composer (Textarea) */}
        <footer className="relative z-10 shrink-0 px-4 pb-5 pt-2 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-5xl 2xl:max-w-6xl">
            <div className="rounded-2xl border border-border/90 bg-card/90 p-3.5 shadow-[0_12px_40px_-14px_rgba(0,0,0,0.45)] backdrop-blur-xl transition-all focus-within:border-emerald-500/60 focus-within:ring-2 focus-within:ring-emerald-500/20">
              <textarea
                ref={textareaRef}
                rows={2}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask SmartStock AI about stock, imports, warehouses..."
                className="w-full resize-none bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              <div className="mt-2.5 flex items-center justify-between border-t border-border/60 pt-2.5">
                <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                  <span className="hidden sm:inline">
                    {isActiveLoading
                      ? "Analyzing live SmartStock data..."
                      : "Enter to send · Shift + Enter for new line"}
                  </span>
                  <span className="sm:hidden">
                    {isActiveLoading ? "Analyzing data..." : "Live SmartStock data"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleSend}
                  disabled={!draft.trim() || isActiveLoading}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-700 to-emerald-600 px-4 py-1.5 text-xs font-semibold text-white shadow-[0_4px_14px_-4px_rgba(16,185,129,0.5)] transition-all hover:from-emerald-600 hover:to-emerald-500 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
                >
                  {isActiveLoading ? "Thinking" : "Send"}
                  {isActiveLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
