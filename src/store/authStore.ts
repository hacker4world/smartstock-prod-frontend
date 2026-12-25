import { Account, AccountRole } from "@/models/Account.model";
import { PermissionName } from "@/models/permissions.enum";
import {
  connectNotificationSocket,
  disconnectNotificationSocket,
} from "@/services/notification-socket.service";
import { useNotificationStore } from "@/store/notificationStore";
import { create } from "zustand";

export interface AuthState {
  account: Account | null;
  token: string | null;
  role: AccountRole | null;
  permissions: { id: number; name: string }[] | null;
  setAuth: (account: Account, token: string) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>()((set) => ({
  account: null,
  token: null,
  role: null,
  permissions: null,

  setAuth: (account: Account, token: string) => {
    const permissions = account.role?.permissions ?? null;
    set({
      account,
      token,
      role: account.role ?? null,
      permissions,
    });

    const canReceiveNotifications =
      permissions?.some(
        (permission) =>
          permission.name === PermissionName.RECEIVE_NOTIFICATIONS,
      ) ?? false;

    if (canReceiveNotifications) {
      connectNotificationSocket(account.id, token);
    } else {
      disconnectNotificationSocket();
    }
  },

  clearAuth: () => {
    disconnectNotificationSocket();
    useNotificationStore.getState().reset();
    set({ account: null, token: null, role: null, permissions: null });
  },
}));
