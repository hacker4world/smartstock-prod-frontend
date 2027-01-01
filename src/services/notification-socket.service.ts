import { createElement } from "react";
import { io, type Socket } from "socket.io-client";
import { toast } from "sonner";
import type { InboxNotification } from "@/models/notification.model";
import {
  AI_AGENT_FEEDBACK_EVENT,
  isAiAgentFeedbackEvent,
} from "@/models/AiAgentFeedback.model";
import { publishAgentFeedback } from "@/services/agent-feedback.service";
import {
  NOTIFICATION_TOAST_DURATION,
  NotificationToast,
} from "@/components/notifications/NotificationToast";
import { useNotificationStore } from "@/store/notificationStore";
import { useMobileNotificationStore } from "@/store/mobileNotificationStore";
import {
  registerNotificationTitleListeners,
  resetNotificationTitle,
  showPendingNotificationInTitle,
  unregisterNotificationTitleListeners,
} from "@/services/notification-title.service";

let socket: Socket | null = null;
let connectedAccountId: number | null = null;
let connectedToken: string | null = null;

function getSocketUrl(): string {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;
  if (apiBaseUrl && apiBaseUrl.trim().length > 0) {
    return apiBaseUrl.replace(/\/+$/, "");
  }
  if (typeof window !== "undefined") {
    return window.location.origin;
  }
  return "http://localhost:3000";
}

/**
 * Opens (or reuses) the realtime WebSocket for the authenticated account.
 * The backend validates the JWT on the handshake and only emits events
 * addressed to this account: inbox notifications for permitted users and
 * AI agent progress steps for the user who started a chat request.
 */
export function connectNotificationSocket(
  accountId: number,
  token: string,
): Socket {
  if (
    socket &&
    connectedAccountId === accountId &&
    connectedToken === token
  ) {
    return socket;
  }

  disconnectNotificationSocket();

  connectedAccountId = accountId;
  connectedToken = token;

  registerNotificationTitleListeners();

  const currentSocket = io(getSocketUrl(), {
    path: "/socket.io",
    withCredentials: true,
    auth: { token },
    reconnection: true,
  });

  currentSocket.on("notification", (notification: InboxNotification) => {
    if (!notification || typeof notification !== "object") return;

    const added = useNotificationStore
      .getState()
      .receiveNotification(accountId, notification);
    if (!added) return;

    showPendingNotificationInTitle();

    toast.custom(
      (toastId) =>
        createElement(NotificationToast, { notification, toastId }),
      {
        duration: NOTIFICATION_TOAST_DURATION,
        className: "!border-0 !bg-transparent !p-0 !shadow-none",
      },
    );
  });

  currentSocket.on("mobile-notification", (notification: InboxNotification) => {
    if (!notification || typeof notification !== "object") return;

    const added = useMobileNotificationStore
      .getState()
      .receiveNotification(accountId, notification);
    if (!added) return;

    showPendingNotificationInTitle();

    toast.custom(
      (toastId) =>
        createElement(NotificationToast, { notification, toastId }),
      {
        duration: NOTIFICATION_TOAST_DURATION,
        className: "!border-0 !bg-transparent !p-0 !shadow-none",
      },
    );
  });

  currentSocket.on(AI_AGENT_FEEDBACK_EVENT, (event: unknown) => {
    if (!isAiAgentFeedbackEvent(event)) return;
    publishAgentFeedback(event);
  });

  socket = currentSocket;
  return currentSocket;
}

/** Closes the notifications WebSocket (called on logout). */
export function disconnectNotificationSocket(): void {
  if (socket) {
    socket.off();
    socket.disconnect();
    socket = null;
  }
  unregisterNotificationTitleListeners();
  resetNotificationTitle();
  connectedAccountId = null;
  connectedToken = null;
}

export function isNotificationSocketConnected(): boolean {
  return socket?.connected ?? false;
}
