import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { InboxNotification } from "@/models/notification.model";
import { NotificationType } from "@/models/notification.model";
import { NotificationToast } from "@/components/notifications/NotificationToast";

const mocks = vi.hoisted(() => ({
  toast: {
    dismiss: vi.fn(),
  },
}));

vi.mock("sonner", () => ({
  toast: mocks.toast,
}));

const notification: InboxNotification = {
  id: 3,
  notificationId: 12,
  date: "2026-12-21T10:00:00.000Z",
  message: "Import #42 confirmé",
  type: NotificationType.IMPORT_CONFIRMED,
  isSeen: false,
};

describe("NotificationToast", () => {
  beforeEach(() => {
    mocks.toast.dismiss.mockClear();
  });

  it("renders the notification type, message and date", () => {
    render(
      <NotificationToast notification={notification} toastId="toast-1" />,
    );

    expect(screen.getByText("Import confirmé")).toBeTruthy();
    expect(screen.getByText("Import #42 confirmé")).toBeTruthy();
    expect(screen.getByText(/21 décembre 2026/)).toBeTruthy();
  });

  it("dismisses the toast from the close button", () => {
    render(
      <NotificationToast notification={notification} toastId="toast-1" />,
    );

    fireEvent.click(screen.getByLabelText("Fermer la notification"));

    expect(mocks.toast.dismiss).toHaveBeenCalledWith("toast-1");
  });
});
