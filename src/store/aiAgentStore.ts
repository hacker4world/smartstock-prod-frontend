import { create } from "zustand";
import { resolveAiFileUrl } from "@/components/ai/aiFile";
import type { AiDisplayImage } from "@/components/ai/AiImageAttachments";
import type { AiAgentFeedbackEvent } from "@/models/AiAgentFeedback.model";
import { subscribeToAgentFeedback } from "@/services/agent-feedback.service";
import {
  aiService,
  extractAiMessageAttachments,
  getAiErrorMessage,
  type AiConversationDetail,
  type AiStoredMessage,
} from "@/services/ai.service";
import { base_url } from "@/services/axios.client";

export interface AiChatMessage {
  id: string;
  role: "assistant" | "user";
  content: string;
  timestamp: string;
  isError?: boolean;
  images?: AiDisplayImage[];
}

export interface AiConversation {
  /** UI-local id (stable whether draft or persisted). */
  id: string;
  /** Backend conversation id once the draft has been saved. */
  remoteId?: number;
  title: string;
  updatedAt: string;
  messages: AiChatMessage[];
  /** True for locally-created conversations not saved on the backend yet. */
  isDraft?: boolean;
  /** Whether full history has been fetched from the backend. */
  messagesLoaded?: boolean;
}

function formatTime(date: Date | string = new Date()): string {
  const value = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(value.getTime())) return "";
  return value.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatUpdatedAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return formatTime(date);
  }
  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
  });
}

const DEFAULT_CONVERSATION_TITLE = "Nouvelle conversation";
const DEFAULT_IMAGE_CONVERSATION_TITLE = "Analyse d'image";

function safeCreateObjectUrl(file: File): string | undefined {
  if (typeof URL === "undefined" || typeof URL.createObjectURL !== "function") {
    return undefined;
  }
  try {
    return URL.createObjectURL(file);
  } catch {
    return undefined;
  }
}

function safeRevokeObjectUrl(url: string | undefined): void {
  if (
    !url ||
    !url.startsWith("blob:") ||
    typeof URL === "undefined" ||
    typeof URL.revokeObjectURL !== "function"
  ) {
    return;
  }
  try {
    URL.revokeObjectURL(url);
  } catch {
    // Best-effort cleanup.
  }
}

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

function createDraftConversation(): AiConversation {
  return {
    id: makeId("draft"),
    title: DEFAULT_CONVERSATION_TITLE,
    updatedAt: "À l'instant",
    messages: [createWelcomeMessage()],
    isDraft: true,
    messagesLoaded: true,
  };
}

/**
 * Keeps the user-visible transcript (user turns and assistant answers) from
 * the full persisted history, ignoring internal reasoning and tool payloads.
 */
function mapStoredMessages(messages: AiStoredMessage[]): AiChatMessage[] {
  const mapped: AiChatMessage[] = [];
  for (const message of messages) {
    if (message.type === "user_message") {
      const attachments = extractAiMessageAttachments(message.metadata);
      const images: AiDisplayImage[] = attachments.map((item) => ({
        id: item.id,
        fileName: item.fileName,
        url: resolveAiFileUrl(item.url, base_url),
      }));
      mapped.push({
        id: `stored-${message.id}`,
        role: "user",
        content: message.content ?? "",
        timestamp: formatTime(message.createdAt),
        ...(images.length > 0 ? { images } : {}),
      });
      continue;
    }

    if (
      message.type === "final_message" ||
      message.type === "assistant_message"
    ) {
      const content = message.content?.trim();
      if (content) {
        mapped.push({
          id: `stored-${message.id}`,
          role: "assistant",
          content,
          timestamp: formatTime(message.createdAt),
        });
      }
    }
  }
  return mapped;
}

function withoutLoading(
  loading: Record<string, boolean>,
  conversationId: string,
): Record<string, boolean> {
  const next = { ...loading };
  delete next[conversationId];
  return next;
}

function withoutKey<T>(
  record: Record<string, T>,
  key: string,
): Record<string, T> {
  const next = { ...record };
  delete next[key];
  return next;
}

interface AiAgentState {
  isOpen: boolean;
  loadingConversationIds: Record<string, boolean>;
  loadingHistoryIds: Record<string, boolean>;
  /** Latest realtime agent action keyed by local conversation id. */
  agentFeedbackByConversation: Record<string, AiAgentFeedbackEvent>;
  /** In-flight request id keyed by local conversation id. */
  activeRequestIds: Record<string, string>;
  conversations: AiConversation[];
  activeConversationId: string;
  conversationsLoading: boolean;
  conversationsError: string | null;
  toggleOpen: () => void;
  setOpen: (open: boolean) => void;
  fetchConversations: () => Promise<void>;
  selectConversation: (id: string) => void;
  loadConversationMessages: (id: string) => Promise<void>;
  createNewConversation: () => void;
  deleteConversation: (id: string) => Promise<void>;
  sendMessage: (text: string, files?: File[]) => Promise<void>;
  retryMessage: (messageId: string) => Promise<void>;
  receiveAgentFeedback: (event: AiAgentFeedbackEvent) => void;
  resetChat: () => void;
}

/** Incremented on reset so stale in-flight responses are ignored. */
let sessionEpoch = 0;
/** Deduplicates concurrent initial list fetches from multiple components. */
let conversationsFetch: Promise<void> | null = null;
/** Retains local files for failed image turns so retry can re-upload them. */
const retryFilesByMessageId = new Map<string, File[]>();
/** Tracks created object URLs per conversation so they can be revoked cleanly. */
const objectUrlsByConversationId = new Map<string, string[]>();

function trackConversationUrls(conversationId: string, urls: string[]): void {
  if (urls.length === 0) return;
  const existing = objectUrlsByConversationId.get(conversationId) ?? [];
  objectUrlsByConversationId.set(conversationId, [...existing, ...urls]);
}

function revokeConversationUrls(conversationId: string): void {
  const urls = objectUrlsByConversationId.get(conversationId);
  if (!urls) return;
  for (const url of urls) safeRevokeObjectUrl(url);
  objectUrlsByConversationId.delete(conversationId);
}

const initialDraft = createDraftConversation();

export const useAiAgentStore = create<AiAgentState>((set, get) => ({
  isOpen: false,
  loadingConversationIds: {},
  loadingHistoryIds: {},
  agentFeedbackByConversation: {},
  activeRequestIds: {},
  conversations: [initialDraft],
  activeConversationId: initialDraft.id,
  conversationsLoading: false,
  conversationsError: null,

  toggleOpen: () => set((state) => ({ isOpen: !state.isOpen })),

  setOpen: (open) => set({ isOpen: open }),

  fetchConversations: async () => {
    if (conversationsFetch) return conversationsFetch;

    set({ conversationsLoading: true, conversationsError: null });
    conversationsFetch = (async () => {
      try {
        const list = await aiService.listConversations();
        set((state) => {
          const existingByRemoteId = new Map<number, AiConversation>();
          for (const conv of state.conversations) {
            if (conv.remoteId !== undefined) {
              existingByRemoteId.set(conv.remoteId, conv);
            }
          }

          // Keep locally-created conversations (in-flight drafts and chats)
          // that are not yet represented in the backend list.
          const localConversations = state.conversations.filter(
            (conv) => conv.remoteId === undefined,
          );
          const serverConversations = list.map((summary) => {
            const existing = existingByRemoteId.get(summary.id);
            if (existing) {
              return { ...existing, title: existing.title || summary.name };
            }
            return {
              id: `conv-${summary.id}`,
              remoteId: summary.id,
              title: summary.name || DEFAULT_CONVERSATION_TITLE,
              updatedAt: "",
              messages: [],
              isDraft: false,
              messagesLoaded: false,
            } satisfies AiConversation;
          });

          const nextConversations = [
            ...localConversations,
            ...serverConversations,
          ];
          const activeStillExists = nextConversations.some(
            (conv) => conv.id === state.activeConversationId,
          );
          return {
            conversations: nextConversations,
            activeConversationId: activeStillExists
              ? state.activeConversationId
              : (nextConversations[0]?.id ?? state.activeConversationId),
            conversationsLoading: false,
            conversationsError: null,
          };
        });
      } catch (error) {
        set({
          conversationsLoading: false,
          conversationsError: getAiErrorMessage(error),
        });
      } finally {
        conversationsFetch = null;
      }
    })();

    return conversationsFetch;
  },

  selectConversation: (id) => {
    if (!get().conversations.some((conv) => conv.id === id)) return;
    set({ activeConversationId: id });
    void get().loadConversationMessages(id);
  },

  loadConversationMessages: async (id) => {
    const state = get();
    const conversation = state.conversations.find((conv) => conv.id === id);
    if (
      !conversation ||
      conversation.remoteId === undefined ||
      conversation.messagesLoaded ||
      state.loadingHistoryIds[id]
    ) {
      return;
    }

    set((current) => ({
      loadingHistoryIds: {
        ...current.loadingHistoryIds,
        [id]: true,
      },
      conversationsError: null,
    }));

    try {
      const detail: AiConversationDetail = await aiService.getConversation(
        conversation.remoteId,
      );
      set((current) => ({
        conversations: current.conversations.map((conv) =>
          conv.id === id
            ? {
                ...conv,
                title: detail.name || conv.title,
                updatedAt: formatUpdatedAt(detail.updatedAt),
                messages: mapStoredMessages(detail.messages),
                messagesLoaded: true,
              }
            : conv,
        ),
        loadingHistoryIds: withoutLoading(current.loadingHistoryIds, id),
      }));
    } catch (error) {
      set((current) => ({
        loadingHistoryIds: withoutLoading(current.loadingHistoryIds, id),
        conversationsError: getAiErrorMessage(error),
      }));
    }
  },

  createNewConversation: () => {
    const state = get();
    const existingEmptyDraft = state.conversations.find(
      (conv) =>
        conv.remoteId === undefined &&
        !conv.messages.some((message) => message.role === "user") &&
        !state.loadingConversationIds[conv.id],
    );
    if (existingEmptyDraft) {
      set({
        activeConversationId: existingEmptyDraft.id,
        conversationsError: null,
      });
      return;
    }

    const draft = createDraftConversation();
    set((current) => ({
      conversations: [draft, ...current.conversations],
      activeConversationId: draft.id,
      conversationsError: null,
    }));
  },

  deleteConversation: async (id) => {
    const state = get();
    const conversation = state.conversations.find((conv) => conv.id === id);
    if (!conversation) return;
    // Avoid deleting a conversation while its assistant request is running.
    if (state.loadingConversationIds[id]) return;

    if (conversation.remoteId !== undefined) {
      try {
        await aiService.deleteConversation(conversation.remoteId);
      } catch (error) {
        set({ conversationsError: getAiErrorMessage(error) });
        return;
      }
    }

    let nextActiveId = "";
    revokeConversationUrls(id);
    for (const message of conversation.messages) {
      retryFilesByMessageId.delete(message.id);
    }
    set((current) => {
      let remaining = current.conversations.filter((conv) => conv.id !== id);
      let activeId = current.activeConversationId;
      if (activeId === id) {
        activeId = remaining[0]?.id ?? "";
      }
      if (remaining.length === 0) {
        const fallback = createDraftConversation();
        remaining = [fallback];
        activeId = fallback.id;
      }
      nextActiveId = activeId;
      return {
        conversations: remaining,
        activeConversationId: activeId,
        loadingConversationIds: withoutLoading(
          current.loadingConversationIds,
          id,
        ),
        loadingHistoryIds: withoutLoading(current.loadingHistoryIds, id),
        agentFeedbackByConversation: withoutKey(
          current.agentFeedbackByConversation,
          id,
        ),
        activeRequestIds: withoutKey(current.activeRequestIds, id),
        conversationsError: null,
      };
    });

    if (nextActiveId) {
      void get().loadConversationMessages(nextActiveId);
    }
  },

  sendMessage: async (text, files = []) => {
    const trimmed = text.trim();
    const attachedFiles = files.filter(Boolean);
    if (!trimmed && attachedFiles.length === 0) return;

    const stateBefore = get();
    const targetId = stateBefore.activeConversationId;
    const targetConversation = stateBefore.conversations.find(
      (conv) => conv.id === targetId,
    );
    if (!targetConversation) return;
    if (
      stateBefore.loadingConversationIds[targetId] ||
      stateBefore.loadingHistoryIds[targetId]
    ) {
      return;
    }

    const epoch = sessionEpoch;
    const requestId = makeId("req");
    const localPreviewUrls: string[] = [];
    const optimisticImages: AiDisplayImage[] = attachedFiles.map((file) => {
      const previewUrl = safeCreateObjectUrl(file);
      if (previewUrl) localPreviewUrls.push(previewUrl);
      return {
        fileName: file.name,
        url: previewUrl ?? "",
        previewUrl,
      };
    });
    trackConversationUrls(targetId, localPreviewUrls);

    const userMessageId = makeId("user");
    if (attachedFiles.length > 0) {
      retryFilesByMessageId.set(userMessageId, attachedFiles);
    }

    const userMessage: AiChatMessage = {
      id: userMessageId,
      role: "user",
      content: trimmed,
      timestamp: formatTime(),
      ...(optimisticImages.length > 0 ? { images: optimisticImages } : {}),
    };

    set((state) => ({
      conversations: state.conversations.map((conv) =>
        conv.id === targetId
          ? {
              ...conv,
              updatedAt: "À l'instant",
              messages: [...conv.messages, userMessage],
            }
          : conv,
      ),
      loadingConversationIds: {
        ...state.loadingConversationIds,
        [targetId]: true,
      },
      agentFeedbackByConversation: withoutKey(
        state.agentFeedbackByConversation,
        targetId,
      ),
      activeRequestIds: {
        ...state.activeRequestIds,
        [targetId]: requestId,
      },
      conversationsError: null,
    }));

    try {
      let uploadedAttachmentIds: number[] = [];
      if (attachedFiles.length > 0) {
        const uploaded = await Promise.all(
          attachedFiles.map((file) => aiService.uploadAttachment(file)),
        );
        if (epoch !== sessionEpoch) return;
        uploadedAttachmentIds = uploaded.map((item) => item.id);
        const resolvedImages: AiDisplayImage[] = uploaded.map((item, idx) => ({
          id: item.id,
          fileName: item.fileName,
          url: resolveAiFileUrl(item.url, base_url),
          previewUrl: optimisticImages[idx]?.previewUrl,
        }));
        set((state) => ({
          conversations: state.conversations.map((conv) =>
            conv.id === targetId
              ? {
                  ...conv,
                  messages: conv.messages.map((msg) =>
                    msg.id === userMessageId
                      ? { ...msg, images: resolvedImages }
                      : msg,
                  ),
                }
              : conv,
          ),
        }));
      }

      let remoteId = targetConversation.remoteId;
      if (remoteId === undefined) {
        // First message of a draft: persist the conversation with an
        // AI-resolved name before running the chat turn.
        const created = await aiService.createConversation(
          trimmed || DEFAULT_IMAGE_CONVERSATION_TITLE,
        );
        remoteId = created.id;
        if (epoch !== sessionEpoch) return;

        set((state) => ({
          conversations: state.conversations.map((conv) =>
            conv.id === targetId
              ? {
                  ...conv,
                  remoteId: created.id,
                  title: created.name || conv.title,
                  isDraft: false,
                  messagesLoaded: true,
                }
              : conv,
          ),
        }));
      }

      const response =
        uploadedAttachmentIds.length > 0
          ? await aiService.chat(
              remoteId,
              trimmed,
              requestId,
              uploadedAttachmentIds,
            )
          : await aiService.chat(remoteId, trimmed, requestId);
      if (epoch !== sessionEpoch) return;

      retryFilesByMessageId.delete(userMessageId);

      const assistantMessage: AiChatMessage = {
        id: makeId("assistant"),
        role: "assistant",
        content: response.reply.trim() || "I could not generate a response. Please try again.",
        timestamp: formatTime(),
      };

      set((state) => ({
        conversations: state.conversations.map((conv) =>
          conv.id === targetId
            ? {
                ...conv,
                remoteId: conv.remoteId ?? response.conversationId,
                updatedAt: "À l'instant",
                messages: [...conv.messages, assistantMessage],
                messagesLoaded: true,
              }
            : conv,
        ),
        loadingConversationIds: withoutLoading(
          state.loadingConversationIds,
          targetId,
        ),
        agentFeedbackByConversation: withoutKey(
          state.agentFeedbackByConversation,
          targetId,
        ),
        activeRequestIds: withoutKey(state.activeRequestIds, targetId),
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
        agentFeedbackByConversation: withoutKey(
          state.agentFeedbackByConversation,
          targetId,
        ),
        activeRequestIds: withoutKey(state.activeRequestIds, targetId),
      }));
    }
  },

  retryMessage: async (messageId) => {
    const state = get();
    const active = state.conversations.find(
      (conv) => conv.id === state.activeConversationId,
    );
    const message = active?.messages.find((msg) => msg.id === messageId);
    if (!message || message.role !== "user") return;
    const files = retryFilesByMessageId.get(messageId) ?? [];
    await get().sendMessage(message.content, files);
  },

  receiveAgentFeedback: (event) => {
    const state = get();
    const conversation = state.conversations.find(
      (conv) => conv.remoteId === event.conversationId,
    );
    if (!conversation) return;
    if (state.activeRequestIds[conversation.id] !== event.requestId) return;

    // Keep only the latest action: the UI replaces the displayed step instead
    // of accumulating a history list. Ignore stale/duplicate events.
    const current = state.agentFeedbackByConversation[conversation.id];
    if (current && event.step <= current.step) return;

    set((currentState) => ({
      agentFeedbackByConversation: {
        ...currentState.agentFeedbackByConversation,
        [conversation.id]: event,
      },
    }));
  },

  resetChat: () => {
    sessionEpoch += 1;
    for (const convId of Array.from(objectUrlsByConversationId.keys())) {
      revokeConversationUrls(convId);
    }
    retryFilesByMessageId.clear();
    const fresh = createDraftConversation();
    set((state) => ({
      conversations: [
        fresh,
        ...state.conversations.filter(
          (conv) =>
            conv.remoteId !== undefined ||
            conv.messages.some((message) => message.role === "user"),
        ),
      ],
      activeConversationId: fresh.id,
      loadingConversationIds: {},
      loadingHistoryIds: {},
      agentFeedbackByConversation: {},
      activeRequestIds: {},
      conversationsError: null,
    }));
  },
}));

subscribeToAgentFeedback((event) => {
  useAiAgentStore.getState().receiveAgentFeedback(event);
});
