import { Account, AccountRole } from "@/models/Account.model";
import {
  connectNotificationSocket,
  disconnectNotificationSocket,
} from "@/services/notification-socket.service";
import { useNotificationStore } from "@/store/notificationStore";
import { useMobileNotificationStore } from "@/store/mobileNotificationStore";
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

    // The shared realtime socket also carries the authenticated user's AI
    // agent progress events, so every confirmed account must connect.
    connectNotificationSocket(account.id, token);
  },

  clearAuth: () => {
    disconnectNotificationSocket();
    useNotificationStore.getState().reset();
    useMobileNotificationStore.getState().reset();
    set({ account: null, token: null, role: null, permissions: null });
  },
}));
