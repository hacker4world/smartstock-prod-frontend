import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { InboxNotification } from "@/models/notification.model";
import { NotificationType } from "@/models/notification.model";

const mocks = vi.hoisted(() => ({
  fetchAllNotifications: vi.fn(),
  fetchUnseenNotifications: vi.fn(),
  markInboxNotificationAsSeen: vi.fn(),
  markAllInboxNotificationsAsSeen: vi.fn(),
  clearAllInboxNotifications: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("@/services/notifications.service", () => ({
  fetchAllNotifications: mocks.fetchAllNotifications,
  fetchUnseenNotifications: mocks.fetchUnseenNotifications,
  markInboxNotificationAsSeen: mocks.markInboxNotificationAsSeen,
  markAllInboxNotificationsAsSeen: mocks.markAllInboxNotificationsAsSeen,
  clearAllInboxNotifications: mocks.clearAllInboxNotifications,
}));

vi.mock("sonner", () => ({ toast: mocks.toast }));

vi.mock("@/components/layout/DashboardLayout", () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

import { NotificationsPage } from "@/pages/notifications/NotificationsPage";
import { useAuthStore } from "@/store/authStore";
import { useNotificationStore } from "@/store/notificationStore";

const notifications: InboxNotification[] = [
  {
    id: 1,
    notificationId: 101,
    date: "2026-12-20T12:00:00",
    message: "Nouvelle entrée enregistrée",
    type: NotificationType.NEW_IMPORT,
    isSeen: false,
  },
  {
    id: 2,
    notificationId: 102,
    date: "2026-12-10T12:00:00",
    message: "Sortie confirmée",
    type: NotificationType.EXPORT_CONFIRMED,
    isSeen: true,
  },
];

describe("NotificationsPage", () => {
  beforeEach(() => {
    useNotificationStore.getState().reset();
    useAuthStore.setState({ account: { id: 5 } as never });
    mocks.fetchAllNotifications.mockReset();
    mocks.markInboxNotificationAsSeen.mockReset();
    mocks.markAllInboxNotificationsAsSeen.mockReset();
    mocks.clearAllInboxNotifications.mockReset();
    mocks.toast.success.mockReset();
    mocks.fetchAllNotifications.mockResolvedValue({
      data: { items: notifications, unseenCount: 1 },
    });
    mocks.markInboxNotificationAsSeen.mockResolvedValue({ data: null });
    mocks.markAllInboxNotificationsAsSeen.mockResolvedValue({ data: null });
    mocks.clearAllInboxNotifications.mockResolvedValue({ data: null });
  });

  it("lists read and unread notifications and marks one as seen", async () => {
    render(<NotificationsPage />);

    expect(
      await screen.findByText("Nouvelle entrée enregistrée"),
    ).toBeInTheDocument();
    expect(screen.getByText("Sortie confirmée")).toBeInTheDocument();
    expect(screen.getByText("Non lue")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Marquer comme lue" }));

    await waitFor(() => {
      expect(mocks.markInboxNotificationAsSeen).toHaveBeenCalledWith(1);
    });
    expect(screen.queryByText("Non lue")).not.toBeInTheDocument();
  });

  it("filters notifications by type and date", async () => {
    render(<NotificationsPage />);
    await screen.findByText("Nouvelle entrée enregistrée");

    fireEvent.change(screen.getByLabelText("Type"), {
      target: { value: NotificationType.EXPORT_CONFIRMED },
    });
    expect(screen.queryByText("Nouvelle entrée enregistrée")).not.toBeInTheDocument();
    expect(screen.getByText("Sortie confirmée")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Réinitialiser/ }));
    fireEvent.change(screen.getByLabelText("Du"), {
      target: { value: "2026-12-15" },
    });
    expect(screen.getByText("Nouvelle entrée enregistrée")).toBeInTheDocument();
    expect(screen.queryByText("Sortie confirmée")).not.toBeInTheDocument();
  });

  it("marks all as read and clears the inbox after confirmation", async () => {
    render(<NotificationsPage />);
    await screen.findByText("Nouvelle entrée enregistrée");

    fireEvent.click(
      screen.getByRole("button", { name: /Tout marquer comme lu/ }),
    );
    await waitFor(() => {
      expect(mocks.markAllInboxNotificationsAsSeen).toHaveBeenCalledTimes(1);
    });
    expect(mocks.toast.success).toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /Tout effacer/ }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Tout effacer" }),
    );

    await waitFor(() => {
      expect(mocks.clearAllInboxNotifications).toHaveBeenCalledTimes(1);
    });
    expect(
      screen.queryByText("Nouvelle entrée enregistrée"),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Sortie confirmée")).not.toBeInTheDocument();
  });

  it("supports search clearing and active filter chips", async () => {
    render(<NotificationsPage />);
    await screen.findByText("Nouvelle entrée enregistrée");

    const searchInput = screen.getByLabelText("Rechercher une notification");
    fireEvent.change(searchInput, { target: { value: "Sortie" } });
    expect(
      screen.queryByText("Nouvelle entrée enregistrée"),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Sortie confirmée")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Effacer la recherche" }),
    );
    expect(screen.getByText("Nouvelle entrée enregistrée")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Type"), {
      target: { value: NotificationType.NEW_IMPORT },
    });
    expect(screen.queryByText("Sortie confirmée")).not.toBeInTheDocument();
    expect(screen.getByText("Nouvelle entrée enregistrée")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Retirer le filtre Type" }),
    );
    expect(screen.getByText("Sortie confirmée")).toBeInTheDocument();
  });
});
