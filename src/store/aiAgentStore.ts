import { create } from "zustand";
import { aiService, getAiErrorMessage } from "@/services/ai.service";

export interface AiChatMessage {
  id: string;
  role: "assistant" | "user";
  content: string;
  timestamp: string;
  isError?: boolean;
}

export interface AiConversation {
  id: string;
  title: string;
  updatedAt: string;
  messages: AiChatMessage[];
}

function formatTime(date: Date = new Date()): string {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

const DEFAULT_CONVERSATION_TITLE = "Nouvelle conversation";

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function createWelcomeMessage(): AiChatMessage {
  return {
    id: makeId("welcome"),
    role: "assistant",
    content:
      "Bonjour ! Je suis votre assistant IA SmartStock. Posez-moi vos questions sur les niveaux de stock, les quantités par dépôt, l'historique des produits, les documents en attente ou les rapports — j'interroge les données SmartStock en direct pour vous répondre.",
    timestamp: formatTime(),
  };
}

function createWelcomeConversation(): AiConversation {
  return {
    id: makeId("conv"),
    title: DEFAULT_CONVERSATION_TITLE,
    updatedAt: "À l'instant",
    messages: [createWelcomeMessage()],
  };
}

function withoutLoading(
  loading: Record<string, boolean>,
  conversationId: string,
): Record<string, boolean> {
  const next = { ...loading };
  delete next[conversationId];
  return next;
}

interface AiAgentState {
  isOpen: boolean;
  loadingConversationIds: Record<string, boolean>;
  conversations: AiConversation[];
  activeConversationId: string;
  toggleOpen: () => void;
  setOpen: (open: boolean) => void;
  selectConversation: (id: string) => void;
  createNewConversation: () => void;
  deleteConversation: (id: string) => void;
  sendMessage: (text: string) => Promise<void>;
  resetChat: () => void;
}

/** Incremented on reset so stale in-flight responses are ignored. */
let sessionEpoch = 0;

const firstConversation = createWelcomeConversation();

export const useAiAgentStore = create<AiAgentState>((set, get) => ({
  isOpen: false,
  loadingConversationIds: {},
  conversations: [firstConversation],
  activeConversationId: firstConversation.id,

  toggleOpen: () => set((state) => ({ isOpen: !state.isOpen })),

  setOpen: (open) => set({ isOpen: open }),

  selectConversation: (id) => set({ activeConversationId: id }),

  createNewConversation: () => {
    const newConv = createWelcomeConversation();
    newConv.messages = [];
    set((state) => ({
      conversations: [newConv, ...state.conversations],
      activeConversationId: newConv.id,
    }));
  },

  deleteConversation: (id) => {
    set((state) => {
      const remaining = state.conversations.filter((c) => c.id !== id);
      const loading = withoutLoading(state.loadingConversationIds, id);
      if (remaining.length === 0) {
        const fallback = createWelcomeConversation();
        return {
          conversations: [fallback],
          activeConversationId: fallback.id,
          loadingConversationIds: loading,
        };
      }
      const nextActiveId =
        state.activeConversationId === id
          ? remaining[0].id
          : state.activeConversationId;
      return {
        conversations: remaining,
        activeConversationId: nextActiveId,
        loadingConversationIds: loading,
      };
    });
  },

  sendMessage: async (text) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const stateBefore = get();
    const targetId = stateBefore.activeConversationId;
    if (stateBefore.loadingConversationIds[targetId]) return;

    const epoch = sessionEpoch;
    const userMessage: AiChatMessage = {
      id: makeId("user"),
      role: "user",
      content: trimmed,
      timestamp: formatTime(),
    };

    set((state) => ({
      conversations: state.conversations.map((conv) => {
        if (conv.id !== targetId) return conv;
        const shouldRename =
          conv.title === DEFAULT_CONVERSATION_TITLE &&
          !conv.messages.some((message) => message.role === "user");
        return {
          ...conv,
          title: shouldRename
            ? trimmed.length > 36
              ? `${trimmed.slice(0, 36)}...`
              : trimmed
            : conv.title,
          updatedAt: "À l'instant",
          messages: [...conv.messages, userMessage],
        };
      }),
      loadingConversationIds: {
        ...state.loadingConversationIds,
        [targetId]: true,
      },
    }));

    try {
      const reply = await aiService.chat(trimmed);
      if (epoch !== sessionEpoch) return;

      const assistantMessage: AiChatMessage = {
        id: makeId("assistant"),
        role: "assistant",
        content: reply.trim() || "I could not generate a response. Please try again.",
        timestamp: formatTime(),
      };

      set((state) => ({
        conversations: state.conversations.map((conv) =>
          conv.id === targetId
            ? {
                ...conv,
                updatedAt: "À l'instant",
                messages: [...conv.messages, assistantMessage],
              }
            : conv,
        ),
        loadingConversationIds: withoutLoading(
          state.loadingConversationIds,
          targetId,
        ),
      }));
    } catch (error) {
      if (epoch !== sessionEpoch) return;

      const errorMessage: AiChatMessage = {
        id: makeId("assistant-error"),
        role: "assistant",
        content: getAiErrorMessage(error),
        timestamp: formatTime(),
        isError: true,
      };

      set((state) => ({
        conversations: state.conversations.map((conv) =>
          conv.id === targetId
            ? {
                ...conv,
                updatedAt: "À l'instant",
                messages: [...conv.messages, errorMessage],
              }
            : conv,
        ),
        loadingConversationIds: withoutLoading(
          state.loadingConversationIds,
          targetId,
        ),
      }));
    }
  },

  resetChat: () => {
    sessionEpoch += 1;
    const fresh = createWelcomeConversation();
    set({
      conversations: [fresh],
      activeConversationId: fresh.id,
      loadingConversationIds: {},
    });
  },
}));
