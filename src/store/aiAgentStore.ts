import { create } from "zustand";

export interface AiChatMessage {
  id: string;
  role: "assistant" | "user";
  content: string;
  timestamp: string;
}

export interface AiConversation {
  id: string;
  title: string;
  updatedAt: string;
  messages: AiChatMessage[];
}

const INITIAL_CONVERSATIONS: AiConversation[] = [
  {
    id: "conv-1",
    title: "Low stock & warehouse capacity",
    updatedAt: "Just now",
    messages: [
      {
        id: "welcome-1",
        role: "assistant",
        content:
          "Hi! I'm your SmartStock AI assistant. Ask me about inventory levels, pending imports, or warehouse activity.",
        timestamp: "01:40",
      },
      {
        id: "sample-user-1",
        role: "user",
        content: "Which items are running low on stock?",
        timestamp: "01:41",
      },
      {
        id: "sample-assistant-1",
        role: "assistant",
        content:
          "Here is a sample preview:\n• 3 items are below minimum threshold\n• 2 pending imports are awaiting confirmation\n• Warehouse A is at 84% capacity",
        timestamp: "01:41",
      },
    ],
  },
  {
    id: "conv-2",
    title: "Pending import #IMP-204 review",
    updatedAt: "Yesterday",
    messages: [
      {
        id: "c2-1",
        role: "user",
        content: "Summarize pending import #IMP-204 before I confirm it.",
        timestamp: "Yesterday",
      },
      {
        id: "c2-2",
        role: "assistant",
        content:
          "Sample summary for #IMP-204:\n• Supplier: Atlas Industrial Supply\n• Line items: 14 SKUs (420 total units)\n• Destination: Central Warehouse B\n• Status: All quantities match the purchase request.",
        timestamp: "Yesterday",
      },
    ],
  },
  {
    id: "conv-3",
    title: "Construction site material requests",
    updatedAt: "2 days ago",
    messages: [
      {
        id: "c3-1",
        role: "user",
        content: "Are there any urgent requests from construction sites?",
        timestamp: "2 days ago",
      },
      {
        id: "c3-2",
        role: "assistant",
        content:
          "Sample overview:\n• Site North-03 has 2 pending export requests awaiting dispatch.\n• Estimated fulfillment readiness: 96% in stock.",
        timestamp: "2 days ago",
      },
    ],
  },
  {
    id: "conv-4",
    title: "Monthly stock movement report",
    updatedAt: "Dec 14",
    messages: [
      {
        id: "c4-1",
        role: "user",
        content: "Give me a quick recap of this month's imports vs exports.",
        timestamp: "Dec 14",
      },
      {
        id: "c4-2",
        role: "assistant",
        content:
          "Sample monthly recap:\n• Confirmed Imports: 28 shipments\n• Confirmed Exports: 34 dispatches\n• Returns processed: 4 items restocked",
        timestamp: "Dec 14",
      },
    ],
  },
];

const SAMPLE_REPLIES: string[] = [
  "This is a UI design preview — once connected to the backend, I'll fetch live SmartStock data for you.",
  "Sample insight: You can check the Imports and Articles pages for detailed stock movements. Backend integration is coming soon!",
  "Got it! Right now I'm running in design-sample mode without a backend connection.",
];

interface AiAgentState {
  isOpen: boolean;
  isTyping: boolean;
  conversations: AiConversation[];
  activeConversationId: string;
  toggleOpen: () => void;
  setOpen: (open: boolean) => void;
  selectConversation: (id: string) => void;
  createNewConversation: () => void;
  deleteConversation: (id: string) => void;
  sendMessage: (text: string) => void;
  resetChat: () => void;
}

let replyTimer: ReturnType<typeof setTimeout> | null = null;

export const useAiAgentStore = create<AiAgentState>((set, get) => ({
  isOpen: false,
  isTyping: false,
  conversations: INITIAL_CONVERSATIONS,
  activeConversationId: INITIAL_CONVERSATIONS[0].id,

  toggleOpen: () => set((state) => ({ isOpen: !state.isOpen })),

  setOpen: (open) => set({ isOpen: open }),

  selectConversation: (id) => {
    if (replyTimer) {
      clearTimeout(replyTimer);
      replyTimer = null;
    }
    set({ activeConversationId: id, isTyping: false });
  },

  createNewConversation: () => {
    if (replyTimer) {
      clearTimeout(replyTimer);
      replyTimer = null;
    }
    const newId = `conv-${Date.now()}`;
    const newConv: AiConversation = {
      id: newId,
      title: "New conversation",
      updatedAt: "Just now",
      messages: [],
    };
    set((state) => ({
      conversations: [newConv, ...state.conversations],
      activeConversationId: newId,
      isTyping: false,
    }));
  },

  deleteConversation: (id) => {
    set((state) => {
      const remaining = state.conversations.filter((c) => c.id !== id);
      if (remaining.length === 0) {
        const fallbackId = `conv-${Date.now()}`;
        return {
          conversations: [
            {
              id: fallbackId,
              title: "New conversation",
              updatedAt: "Just now",
              messages: [],
            },
          ],
          activeConversationId: fallbackId,
          isTyping: false,
        };
      }
      const nextActiveId =
        state.activeConversationId === id
          ? remaining[0].id
          : state.activeConversationId;
      return {
        conversations: remaining,
        activeConversationId: nextActiveId,
      };
    });
  },

  sendMessage: (text) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const targetId = get().activeConversationId;
    const now = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    const userMessage: AiChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
      timestamp: now,
    };

    set((state) => ({
      conversations: state.conversations.map((conv) => {
        if (conv.id !== targetId) return conv;
        const shouldRename =
          conv.title === "New conversation" && conv.messages.length === 0;
        return {
          ...conv,
          title: shouldRename
            ? trimmed.length > 36
              ? `${trimmed.slice(0, 36)}...`
              : trimmed
            : conv.title,
          updatedAt: "Just now",
          messages: [...conv.messages, userMessage],
        };
      }),
      isTyping: true,
    }));

    if (replyTimer) {
      clearTimeout(replyTimer);
    }

    replyTimer = setTimeout(() => {
      const activeConv = get().conversations.find((c) => c.id === targetId);
      const userCount =
        activeConv?.messages.filter((m) => m.role === "user").length ?? 0;
      const replyIndex = userCount % SAMPLE_REPLIES.length;

      const assistantMessage: AiChatMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: SAMPLE_REPLIES[replyIndex],
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };

      set((state) => ({
        conversations: state.conversations.map((conv) =>
          conv.id === targetId
            ? {
                ...conv,
                updatedAt: "Just now",
                messages: [...conv.messages, assistantMessage],
              }
            : conv,
        ),
        isTyping: false,
      }));
    }, 650);
  },

  resetChat: () => {
    if (replyTimer) {
      clearTimeout(replyTimer);
      replyTimer = null;
    }
    set({
      conversations: INITIAL_CONVERSATIONS,
      activeConversationId: INITIAL_CONVERSATIONS[0].id,
      isTyping: false,
    });
  },
}));
