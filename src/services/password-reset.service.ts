import { apiClient } from "./axios.client";
import type { SuccessResponse } from "../models/Account.model";
import type {
  ChangePasswordDto,
  ForgotPasswordDto,
  ListPasswordResetRequestsDto,
  PaginatedPasswordResetRequests,
  PasswordResetRequest,
} from "../models/PasswordResetRequest.model";

const BASE_URL = "/password-reset-requests";

export const createPasswordResetRequest = async (
  dto: ForgotPasswordDto,
): Promise<SuccessResponse<PasswordResetRequest>> => {
  const { data } = await apiClient.post<SuccessResponse<PasswordResetRequest>>(
    BASE_URL,
    dto,
  );
  return data;
};

export const changePasswordWithRequest = async (
  dto: ChangePasswordDto,
): Promise<SuccessResponse<null>> => {
  const { data } = await apiClient.post<SuccessResponse<null>>(
    `${BASE_URL}/change-password`,
    dto,
  );
  return data;
};

export const listPasswordResetRequests = async (
  dto: ListPasswordResetRequestsDto = {},
): Promise<SuccessResponse<PaginatedPasswordResetRequests>> => {
  const { data } = await apiClient.post<
    SuccessResponse<PaginatedPasswordResetRequests>
  >(`${BASE_URL}/list`, dto);
  return data;
};

export const denyPasswordResetRequest = async (
  id: number,
): Promise<SuccessResponse<PasswordResetRequest>> => {
  const { data } = await apiClient.patch<SuccessResponse<PasswordResetRequest>>(
    `${BASE_URL}/${id}/deny`,
  );
  return data;
};
