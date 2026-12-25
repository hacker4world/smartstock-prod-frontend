import { beforeEach, describe, expect, it, vi } from "vitest";
import { PermissionName } from "@/models/permissions.enum";
import type { Account } from "@/models/Account.model";

const mocks = vi.hoisted(() => ({
  connectNotificationSocket: vi.fn(),
  disconnectNotificationSocket: vi.fn(),
  resetStore: vi.fn(),
}));

vi.mock("@/services/notification-socket.service", () => ({
  connectNotificationSocket: mocks.connectNotificationSocket,
  disconnectNotificationSocket: mocks.disconnectNotificationSocket,
}));

vi.mock("@/store/notificationStore", () => ({
  useNotificationStore: {
    getState: () => ({ reset: mocks.resetStore }),
  },
}));

import { useAuthStore } from "@/store/authStore";

function accountWithPermissions(permissions: string[]): Account {
  return {
    id: 9,
    firstname: "Test",
    lastname: "User",
    username: "test",
    confirmed: true,
    createdAt: "2026-01-01",
    updatedAt: "2026-01-01",
    role: {
      id: 1,
      name: "Role",
      permissions: permissions.map((name, id) => ({ id, name })),
    },
  };
}

describe("authStore notification socket lifecycle", () => {
  beforeEach(() => {
    mocks.connectNotificationSocket.mockClear();
    mocks.disconnectNotificationSocket.mockClear();
    mocks.resetStore.mockClear();
    useAuthStore.getState().clearAuth();
    mocks.connectNotificationSocket.mockClear();
    mocks.disconnectNotificationSocket.mockClear();
    mocks.resetStore.mockClear();
  });

  it("connects after login for every authenticated account so it receives AI progress events", () => {
    useAuthStore
      .getState()
      .setAuth(
        accountWithPermissions([PermissionName.RECEIVE_NOTIFICATIONS]),
        "jwt-token",
      );

    expect(mocks.connectNotificationSocket).toHaveBeenCalledWith(
      9,
      "jwt-token",
    );
  });

  it("also connects without the notifications permission", () => {
    useAuthStore
      .getState()
      .setAuth(accountWithPermissions([PermissionName.ACCESS_PRODUCTS_PAGE]), "jwt-token");

    expect(mocks.connectNotificationSocket).toHaveBeenCalledWith(
      9,
      "jwt-token",
    );
    expect(mocks.disconnectNotificationSocket).not.toHaveBeenCalled();
  });

  it("disconnects and resets notifications on logout", () => {
    useAuthStore
      .getState()
      .setAuth(
        accountWithPermissions([PermissionName.RECEIVE_NOTIFICATIONS]),
        "jwt-token",
      );
    mocks.disconnectNotificationSocket.mockClear();

    useAuthStore.getState().clearAuth();

    expect(mocks.disconnectNotificationSocket).toHaveBeenCalled();
    expect(mocks.resetStore).toHaveBeenCalled();
    expect(useAuthStore.getState().account).toBeNull();
    expect(useAuthStore.getState().token).toBeNull();
  });
});
