import { beforeEach, describe, expect, it, vi } from "vitest";
import type { InboxNotification } from "@/models/notification.model";
import { NotificationType } from "@/models/notification.model";

const mocks = vi.hoisted(() => {
  const socket = {
    connected: true,
    on: vi.fn(),
    off: vi.fn(),
    disconnect: vi.fn(),
  };
  const toast = Object.assign(vi.fn(), {
    custom: vi.fn(),
    dismiss: vi.fn(),
  });
  return {
    socket,
    io: vi.fn(() => socket),
    toast,
    toastCustom: toast.custom,
  };
});

vi.mock("socket.io-client", () => ({
  io: mocks.io,
}));

vi.mock("sonner", () => ({
  toast: mocks.toast,
}));

import {
  connectNotificationSocket,
  disconnectNotificationSocket,
  isNotificationSocketConnected,
} from "@/services/notification-socket.service";
import { subscribeToAgentFeedback } from "@/services/agent-feedback.service";
import { useNotificationStore } from "@/store/notificationStore";

function getNotificationHandler(): (notification: InboxNotification) => void {
  const call = mocks.socket.on.mock.calls.find(
    ([event]) => event === "notification",
  );
  if (!call) throw new Error("notification handler was not registered");
  return call[1] as (notification: InboxNotification) => void;
}

function getAgentFeedbackHandler(): (event: unknown) => void {
  const call = mocks.socket.on.mock.calls.find(
    ([event]) => event === "ai:agent-feedback",
  );
  if (!call) throw new Error("agent feedback handler was not registered");
  return call[1] as (event: unknown) => void;
}

describe("notification-socket.service", () => {
  let documentHidden = false;

  beforeEach(() => {
    disconnectNotificationSocket();
    useNotificationStore.getState().reset();
    mocks.io.mockClear();
    mocks.socket.on.mockClear();
    mocks.socket.off.mockClear();
    mocks.socket.disconnect.mockClear();
    mocks.toast.mockClear();
    mocks.toastCustom.mockClear();
    mocks.socket.connected = true;
    documentHidden = false;
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => documentHidden,
    });
    document.title = "SmartStock";
  });

  it("connects with the token and reuses the socket for the same account", () => {
    const first = connectNotificationSocket(5, "jwt-token");
    const second = connectNotificationSocket(5, "jwt-token");

    expect(second).toBe(first);
    expect(mocks.io).toHaveBeenCalledTimes(1);
    expect(mocks.io).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        path: "/socket.io",
        withCredentials: true,
        auth: { token: "jwt-token" },
      }),
    );
    expect(isNotificationSocketConnected()).toBe(true);
  });

  it("updates the store and shows a toast for a new backend notification", () => {
    connectNotificationSocket(5, "jwt-token");
    const handler = getNotificationHandler();
    const notification: InboxNotification = {
      id: 3,
      notificationId: 12,
      date: "2026-12-21T10:00:00.000Z",
      message: "Import confirmé le 21/12/2026",
      type: NotificationType.IMPORT_CONFIRMED,
      isSeen: false,
    };

    handler(notification);

    expect(useNotificationStore.getState().notifications).toEqual([
      notification,
    ]);
    expect(useNotificationStore.getState().unseenTotal).toBe(1);
    expect(mocks.toast).not.toHaveBeenCalled();
    expect(mocks.toastCustom).toHaveBeenCalledTimes(1);

    const [renderToast, options] = mocks.toastCustom.mock.calls[0];
    expect(options).toEqual(
      expect.objectContaining({
        duration: 6000,
        className: expect.stringContaining("!bg-transparent"),
      }),
    );
    const element = renderToast("toast-1");
    expect(element.props.notification).toEqual(notification);
    expect(element.props.toastId).toBe("toast-1");
  });

  it("updates the tab title when a notification arrives while hidden", () => {
    documentHidden = true;
    connectNotificationSocket(5, "jwt-token");
    const handler = getNotificationHandler();
    const notification: InboxNotification = {
      id: 4,
      notificationId: 13,
      date: "2026-12-21T10:00:00.000Z",
      message: "Nouvelle sortie enregistrée",
      type: NotificationType.NEW_EXPORT,
      isSeen: false,
    };

    handler(notification);

    expect(document.title).toBe("(1) Nouvelle notification — SmartStock");

    documentHidden = false;
    document.dispatchEvent(new Event("visibilitychange"));

    expect(document.title).toBe("SmartStock");
  });

  it("forwards valid AI agent feedback events to subscribers", () => {
    connectNotificationSocket(5, "jwt-token");
    const handler = getAgentFeedbackHandler();
    const received: unknown[] = [];
    const unsubscribe = subscribeToAgentFeedback((event) => {
      received.push(event);
    });

    const event = {
      conversationId: 7,
      requestId: "req-1",
      step: 2,
      phase: "tool_call",
      status: "active",
      round: 1,
      message: "Analyse de la santé des stocks…",
      toolName: "get_stock_health",
      toolLabel: "Analyse de la santé des stocks",
      timestamp: "2026-12-25T10:00:00.000Z",
    };
    handler(event);
    handler({ invalid: true });

    expect(received).toEqual([event]);
    unsubscribe();
    handler(event);
    expect(received).toHaveLength(1);
  });

  it("clears the connection on disconnect", () => {
    connectNotificationSocket(5, "jwt-token");

    disconnectNotificationSocket();

    expect(mocks.socket.off).toHaveBeenCalled();
    expect(mocks.socket.disconnect).toHaveBeenCalled();
    expect(isNotificationSocketConnected()).toBe(false);
  });
});
