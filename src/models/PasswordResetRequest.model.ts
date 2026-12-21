import type { Account } from "./Account.model";

export const PASSWORD_RESET_VALIDITY_MINUTES = 15;
export const PASSWORD_RESET_COOLDOWN_MINUTES = 30;

export interface PasswordResetRequest {
  id: number;
  account: Account;
  createdAt: string;
  valid: boolean;
}

export type PasswordResetRequestStatus = "pending" | "expired" | "invalid";

export interface ForgotPasswordDto {
  username: string;
}

export interface ChangePasswordDto {
  requestId: number;
  newPassword: string;
}

export interface ListPasswordResetRequestsDto {
  page?: number;
  pageSize?: number;
  username?: string;
}

export interface PaginatedPasswordResetRequests {
  items: PasswordResetRequest[];
  total: number;
  page: number;
  pageSize: number;
  lastPage: boolean;
}

export function getPasswordResetRequestExpiry(
  request: PasswordResetRequest,
): Date {
  return new Date(
    new Date(request.createdAt).getTime() +
      PASSWORD_RESET_VALIDITY_MINUTES * 60 * 1000,
  );
}

export function getPasswordResetRequestStatus(
  request: PasswordResetRequest,
  now: number = Date.now(),
): PasswordResetRequestStatus {
  if (!request.valid) return "invalid";
  if (now > getPasswordResetRequestExpiry(request).getTime()) {
    return "expired";
  }
  return "pending";
}
