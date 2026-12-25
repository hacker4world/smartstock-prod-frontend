import { beforeEach, describe, expect, it, vi } from "vitest";
import type { InboxNotification } from "@/models/notification.model";
import { NotificationType } from "@/models/notification.model";

const mocks = vi.hoisted(() => ({
  fetchUnseenNotifications: vi.fn(),
  fetchAllNotifications: vi.fn(),
  markInboxNotificationAsSeen: vi.fn(),
  markAllInboxNotificationsAsSeen: vi.fn(),
  clearAllInboxNotifications: vi.fn(),
}));

vi.mock("@/services/notifications.service", () => ({
  fetchUnseenNotifications: mocks.fetchUnseenNotifications,
  fetchAllNotifications: mocks.fetchAllNotifications,
  markInboxNotificationAsSeen: mocks.markInboxNotificationAsSeen,
  markAllInboxNotificationsAsSeen: mocks.markAllInboxNotificationsAsSeen,
  clearAllInboxNotifications: mocks.clearAllInboxNotifications,
}));

import { useNotificationStore } from "@/store/notificationStore";

function inboxItem(
  id: number,
  notificationId: number,
  date: string,
): InboxNotification {
  return {
    id,
    notificationId,
    date,
    message: `Notification ${notificationId}`,
    type: NotificationType.NEW_IMPORT,
    isSeen: false,
  };
}

describe("notificationStore", () => {
  beforeEach(() => {
    useNotificationStore.getState().reset();
    mocks.fetchUnseenNotifications.mockReset();
    mocks.fetchAllNotifications.mockReset();
    mocks.markInboxNotificationAsSeen.mockReset();
    mocks.markAllInboxNotificationsAsSeen.mockReset();
    mocks.clearAllInboxNotifications.mockReset();
  });

  it("adds a realtime notification to the unseen list", () => {
    const first = inboxItem(1, 10, "2026-12-20T10:00:00.000Z");
    const realtime = inboxItem(2, 11, "2026-12-21T10:00:00.000Z");

    expect(useNotificationStore.getState().receiveNotification(5, first)).toBe(
      true,
    );
    expect(
      useNotificationStore.getState().receiveNotification(5, realtime),
    ).toBe(true);

    const state = useNotificationStore.getState();
    expect(state.ownerId).toBe(5);
    expect(state.unseenTotal).toBe(2);
    expect(state.notifications.map((item) => item.id)).toEqual([2, 1]);
  });

  it("ignores duplicate or other-account realtime notifications", () => {
    const first = inboxItem(1, 10, "2026-12-20T10:00:00.000Z");

    useNotificationStore.getState().receiveNotification(5, first);

    expect(useNotificationStore.getState().receiveNotification(5, first)).toBe(
      false,
    );
    expect(
      useNotificationStore
        .getState()
        .receiveNotification(6, inboxItem(2, 11, "2026-12-21T10:00:00.000Z")),
    ).toBe(false);
    expect(useNotificationStore.getState().unseenTotal).toBe(1);
  });

  it("keeps realtime notifications that arrive while hydration is in flight", async () => {
    const fetched = inboxItem(1, 10, "2026-12-20T10:00:00.000Z");
    const realtime = inboxItem(2, 11, "2026-12-21T10:00:00.000Z");

    let resolveFetch!: (value: any) => void;
    mocks.fetchUnseenNotifications.mockReturnValue(
      new Promise((resolve) => {
        resolveFetch = resolve;
      }),
    );

    const hydration = useNotificationStore.getState().hydrateForAccount(5);
    useNotificationStore.getState().receiveNotification(5, realtime);

    resolveFetch({ data: { items: [fetched], unseenCount: 1 } });
    await hydration;

    const state = useNotificationStore.getState();
    expect(state.notifications.map((item) => item.id)).toEqual([2, 1]);
    expect(state.unseenTotal).toBe(2);
    expect(state.ownerId).toBe(5);
  });

  it("clears the inbox and account ownership on reset", () => {
    useNotificationStore
      .getState()
      .receiveNotification(5, inboxItem(1, 10, "2026-12-20T10:00:00.000Z"));

    useNotificationStore.getState().reset();

    expect(useNotificationStore.getState().notifications).toEqual([]);
    expect(useNotificationStore.getState().ownerId).toBeNull();
    expect(useNotificationStore.getState().unseenTotal).toBe(0);
  });

  it("hydrates every inbox notification including already seen ones", async () => {
    const read = {
      ...inboxItem(1, 10, "2026-12-20T10:00:00.000Z"),
      isSeen: true,
    };
    const unread = inboxItem(2, 11, "2026-12-21T10:00:00.000Z");
    mocks.fetchAllNotifications.mockResolvedValue({
      data: { items: [unread, read], unseenCount: 1 },
    });

    await useNotificationStore.getState().hydrateAllForAccount(5);

    const state = useNotificationStore.getState();
    expect(state.allOwnerId).toBe(5);
    expect(state.allNotifications.map((item) => item.id)).toEqual([2, 1]);
    expect(state.notifications.map((item) => item.id)).toEqual([2]);
    expect(state.unseenTotal).toBe(1);
  });

  it("adds realtime notifications to the full inbox when loaded", async () => {
    const read = {
      ...inboxItem(1, 10, "2026-12-20T10:00:00.000Z"),
      isSeen: true,
    };
    mocks.fetchAllNotifications.mockResolvedValue({
      data: { items: [read], unseenCount: 0 },
    });
    await useNotificationStore.getState().hydrateAllForAccount(5);

    const realtime = inboxItem(2, 11, "2026-12-21T10:00:00.000Z");
    expect(useNotificationStore.getState().receiveNotification(5, realtime)).toBe(
      true,
    );

    const state = useNotificationStore.getState();
    expect(state.allNotifications.map((item) => item.id)).toEqual([2, 1]);
    expect(state.unseenTotal).toBe(1);
  });

  it("marks all notifications as seen optimistically and rolls back on failure", async () => {
    mocks.fetchAllNotifications.mockResolvedValue({
      data: {
        items: [
          inboxItem(1, 10, "2026-12-20T10:00:00.000Z"),
          { ...inboxItem(2, 11, "2026-12-21T10:00:00.000Z"), isSeen: true },
        ],
        unseenCount: 1,
      },
    });
    await useNotificationStore.getState().hydrateAllForAccount(5);
    mocks.markAllInboxNotificationsAsSeen.mockRejectedValue(new Error("fail"));

    await useNotificationStore.getState().markAllAsSeen();

    const state = useNotificationStore.getState();
    expect(state.notifications.map((item) => item.id)).toEqual([1]);
    expect(state.unseenTotal).toBe(1);
    expect(state.allNotifications.find((item) => item.id === 1)?.isSeen).toBe(
      false,
    );
    expect(state.allNotifications.find((item) => item.id === 2)?.isSeen).toBe(
      true,
    );
  });

  it("clears every notification and restores them when the request fails", async () => {
    mocks.fetchAllNotifications.mockResolvedValue({
      data: { items: [inboxItem(1, 10, "2026-12-20T10:00:00.000Z")], unseenCount: 1 },
    });
    await useNotificationStore.getState().hydrateAllForAccount(5);
    mocks.clearAllInboxNotifications.mockRejectedValueOnce(new Error("fail"));

    await expect(useNotificationStore.getState().clearAll()).rejects.toThrow();
    expect(useNotificationStore.getState().allNotifications).toHaveLength(1);

    mocks.clearAllInboxNotifications.mockResolvedValueOnce({ data: null });
    await useNotificationStore.getState().clearAll();
    expect(useNotificationStore.getState().allNotifications).toEqual([]);
    expect(useNotificationStore.getState().unseenTotal).toBe(0);
  });
});
