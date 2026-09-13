import { Account, AccountRole } from "@/models/Account.model";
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
    set({
      account,
      token,
      role: account.role ?? null,
      permissions: account.role?.permissions ?? null,
    });
  },

  clearAuth: () => {
    set({ account: null, token: null, role: null, permissions: null });
  },
}));
