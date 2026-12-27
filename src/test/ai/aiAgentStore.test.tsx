import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  listConversations: vi.fn(),
  getConversation: vi.fn(),
  createConversation: vi.fn(),
  deleteConversation: vi.fn(),
  chat: vi.fn(),
}));

vi.mock("@/services/ai.service", () => ({
  aiService: mocks,
  getAiErrorMessage: () => "Assistant indisponible",
}));

import { useAiAgentStore } from "@/store/aiAgentStore";
import { publishAgentFeedback } from "@/services/agent-feedback.service";

describe("aiAgentStore with persisted conversations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAiAgentStore.setState({
      isOpen: false,
      loadingConversationIds: {},
      loadingHistoryIds: {},
      agentFeedbackByConversation: {},
      activeRequestIds: {},
      conversations: [],
      activeConversationId: "",
      conversationsLoading: false,
      conversationsError: null,
    });
    useAiAgentStore.getState().createNewConversation();
  });

  it("lists saved conversations and loads ordered history when selected", async () => {
    mocks.listConversations.mockResolvedValue([
      { id: 12, name: "Alertes de stock" },
    ]);
    await useAiAgentStore.getState().fetchConversations();

    const listed = useAiAgentStore.getState().conversations;
    const draft = listed.find((conv) => conv.isDraft);
    const saved = listed.find((conv) => conv.remoteId === 12);
    expect(draft).toBeTruthy();
    expect(saved).toMatchObject({
      title: "Alertes de stock",
      messagesLoaded: false,
      messages: [],
    });

    mocks.getConversation.mockResolvedValue({
      id: 12,
      name: "Alertes de stock",
      createdAt: "2026-01-01T09:00:00.000Z",
      updatedAt: "2026-01-01T10:30:00.000Z",
      messages: [
        {
          id: 1,
          sequence: 1,
          turnId: null,
          role: "user",
          type: "user_message",
          content: "Quels produits sont en rupture ?",
          toolCallId: null,
          toolName: null,
          toolArguments: null,
          createdAt: "2026-01-01T09:00:00.000Z",
        },
        {
          id: 2,
          sequence: 2,
          turnId: 1,
          role: "assistant",
          type: "reasoning",
          content: "Je dois appeler l'outil.",
          toolCallId: null,
          toolName: null,
          toolArguments: null,
          createdAt: "2026-01-01T09:00:05.000Z",
        },
        {
          id: 3,
          sequence: 3,
          turnId: 1,
          role: "assistant",
          type: "tool_call",
          content: null,
          toolCallId: "call_1",
          toolName: "get_stock_health",
          toolArguments: "{}",
          createdAt: "2026-01-01T09:00:06.000Z",
        },
        {
          id: 4,
          sequence: 4,
          turnId: 1,
          role: "tool",
          type: "tool_result",
          content: "{}",
          toolCallId: "call_1",
          toolName: "get_stock_health",
          createdAt: "2026-01-01T09:00:07.000Z",
        },
        {
          id: 5,
          sequence: 5,
          turnId: 1,
          role: "assistant",
          type: "final_message",
          content: "3 produits sont en rupture.",
          toolCallId: null,
          toolName: null,
          toolArguments: null,
          createdAt: "2026-01-01T09:00:08.000Z",
        },
      ],
    });

    useAiAgentStore.getState().selectConversation(saved!.id);
    await vi.waitFor(() => {
      const loaded = useAiAgentStore
        .getState()
        .conversations.find((conv) => conv.remoteId === 12);
      expect(loaded?.messagesLoaded).toBe(true);
    });

    expect(mocks.getConversation).toHaveBeenCalledWith(12);
    const loaded = useAiAgentStore
      .getState()
      .conversations.find((conv) => conv.remoteId === 12)!;
    expect(loaded.messages.map((message) => [message.role, message.content])).toEqual([
      ["user", "Quels produits sont en rupture ?"],
      ["assistant", "3 produits sont en rupture."],
    ]);
  });

  it("creates the conversation from the first message then chats with its remote id", async () => {
    mocks.createConversation.mockResolvedValue({
      id: 7,
      name: "Ruptures de stock",
    });
    mocks.chat.mockResolvedValue({
      reply: "Voici la réponse.",
      conversationId: 7,
    });

    await useAiAgentStore.getState().sendMessage("Quels produits sont en rupture ?");

    expect(mocks.createConversation).toHaveBeenCalledWith(
      "Quels produits sont en rupture ?",
    );
    expect(mocks.chat).toHaveBeenCalledWith(
      7,
      "Quels produits sont en rupture ?",
      expect.any(String),
    );

    const state = useAiAgentStore.getState();
    const active = state.conversations.find(
      (conv) => conv.id === state.activeConversationId,
    )!;
    expect(active.remoteId).toBe(7);
    expect(active.title).toBe("Ruptures de stock");
    expect(active.messages.some((message) => message.role === "user")).toBe(true);
    expect(
      active.messages.some(
        (message) =>
          message.role === "assistant" && message.content === "Voici la réponse.",
      ),
    ).toBe(true);
    expect(state.loadingConversationIds[active.id]).toBeUndefined();
  });

  it("sends follow-up messages without recreating the conversation", async () => {
    useAiAgentStore.setState((state) => ({
      conversations: state.conversations.map((conv) => ({
        ...conv,
        remoteId: 7,
        isDraft: false,
        title: "Ruptures de stock",
      })),
    }));
    mocks.chat.mockResolvedValue({
      reply: "Réponse suivante.",
      conversationId: 7,
    });

    await useAiAgentStore.getState().sendMessage("Et par dépôt ?");

    expect(mocks.createConversation).not.toHaveBeenCalled();
    expect(mocks.chat).toHaveBeenCalledWith(7, "Et par dépôt ?", expect.any(String));
  });

  it("keeps only the latest realtime agent action for the active request and clears it on completion", async () => {
    useAiAgentStore.setState((state) => ({
      conversations: state.conversations.map((conv) => ({
        ...conv,
        remoteId: 7,
        isDraft: false,
        messagesLoaded: true,
      })),
    }));

    let resolveChat!: (value: { reply: string; conversationId: number }) => void;
    mocks.chat.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveChat = resolve;
        }),
    );

    const sendPromise = useAiAgentStore
      .getState()
      .sendMessage("Quels produits sont en rupture ?");

    expect(mocks.chat).toHaveBeenCalledTimes(1);
    const requestId = mocks.chat.mock.calls[0][2] as string;
    const conversationId = useAiAgentStore.getState().activeConversationId;

    const feedback = (overrides: Record<string, unknown> = {}) =>
      publishAgentFeedback({
        conversationId: 7,
        requestId,
        step: 1,
        phase: "started",
        status: "active",
        round: 0,
        message: "Analyse de votre demande…",
        timestamp: "2026-01-01T10:00:00.000Z",
        ...overrides,
      });

    feedback();
    expect(
      useAiAgentStore.getState().agentFeedbackByConversation[conversationId]
        ?.message,
    ).toBe("Analyse de votre demande…");

    feedback({
      step: 2,
      phase: "thinking",
      round: 1,
      message: "Analyse des données…",
    });
    feedback({
      step: 3,
      phase: "tool_call",
      round: 1,
      message: "Analyse de la santé des stocks…",
      toolName: "get_stock_health",
      toolLabel: "Analyse de la santé des stocks",
    });
    // Wrong request id or conversation must be ignored.
    feedback({ step: 4, requestId: "other-request", message: "Ignored" });
    feedback({ step: 5, conversationId: 99, message: "Ignored too" });

    const displayed = useAiAgentStore.getState().agentFeedbackByConversation[
      conversationId
    ];
    expect(displayed).toMatchObject({
      step: 3,
      phase: "tool_call",
      message: "Analyse de la santé des stocks…",
    });

    feedback({
      step: 4,
      phase: "tool_result",
      status: "done",
      round: 1,
      message: "Analyse de la santé des stocks",
    });
    expect(
      useAiAgentStore.getState().agentFeedbackByConversation[conversationId],
    ).toMatchObject({
      step: 4,
      phase: "tool_result",
      message: "Analyse de la santé des stocks",
    });

    resolveChat({ reply: "Voici la réponse.", conversationId: 7 });
    await sendPromise;

    const state = useAiAgentStore.getState();
    expect(state.agentFeedbackByConversation[conversationId]).toBeUndefined();
    expect(state.activeRequestIds[conversationId]).toBeUndefined();
    expect(state.loadingConversationIds[conversationId]).toBeUndefined();
  });

  it("deletes a saved conversation through the API", async () => {
    useAiAgentStore.setState((state) => ({
      conversations: [
        ...state.conversations,
        {
          id: "conv-12",
          remoteId: 12,
          title: "À supprimer",
          updatedAt: "",
          messages: [],
          messagesLoaded: true,
        },
      ],
    }));
    mocks.deleteConversation.mockResolvedValue(undefined);

    await useAiAgentStore.getState().deleteConversation("conv-12");

    expect(mocks.deleteConversation).toHaveBeenCalledWith(12);
    expect(
      useAiAgentStore
        .getState()
        .conversations.some((conv) => conv.id === "conv-12"),
    ).toBe(false);
  });

  it("shows an error message and still allows a later retry when chat fails", async () => {
    useAiAgentStore.setState((state) => ({
      conversations: state.conversations.map((conv) => ({
        ...conv,
        remoteId: 7,
        isDraft: false,
      })),
    }));
    mocks.chat.mockRejectedValueOnce(new Error("network error"));
    mocks.chat.mockResolvedValueOnce({
      reply: "Seconde tentative réussie.",
      conversationId: 7,
    });

    await useAiAgentStore.getState().sendMessage("Première tentative");
    let active = useAiAgentStore
      .getState()
      .conversations.find(
        (conv) => conv.id === useAiAgentStore.getState().activeConversationId,
      )!;
    expect(active.messages.at(-1)).toMatchObject({
      role: "assistant",
      content: "Assistant indisponible",
      isError: true,
    });
    expect(useAiAgentStore.getState().loadingConversationIds[active.id]).toBeUndefined();

    await useAiAgentStore.getState().sendMessage("Seconde tentative");
    active = useAiAgentStore
      .getState()
      .conversations.find(
        (conv) => conv.id === useAiAgentStore.getState().activeConversationId,
      )!;
    expect(active.messages.at(-1)).toMatchObject({
      role: "assistant",
      content: "Seconde tentative réussie.",
    });
  });
});
