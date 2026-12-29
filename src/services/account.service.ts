import { apiClient } from "./axios.client";
import {
  Account,
  CreateAccountDto,
  UpdateAccountDto,
  ListAccountDto,
  SuccessResponse,
  PaginatedAccounts,
  LoginDto,
  LoginResponseData,
  AccountActivity,
  AccountActivityType,
} from "../models/Account.model";
import {
  ListPurchaseRequestDto,
  PaginatedPurchaseRequests,
} from "../models/purchaseRequest.model";

const BASE_URL = "/accounts";

export const createAccount = async (
  dto: CreateAccountDto,
): Promise<SuccessResponse<Account>> => {
  const { data } = await apiClient.post<SuccessResponse<Account>>(
    BASE_URL,
    dto,
  );
  return data;
};

export const listAccounts = async (
  dto: ListAccountDto = {},
): Promise<SuccessResponse<PaginatedAccounts>> => {
  const { data } = await apiClient.post<SuccessResponse<PaginatedAccounts>>(
    `${BASE_URL}/list`,
    dto,
  );
  return data;
};

export const acceptAccount = async (
  id: number,
): Promise<SuccessResponse<Account>> => {
  const { data } = await apiClient.patch<SuccessResponse<Account>>(
    `${BASE_URL}/${id}/accept`,
  );
  return data;
};

export const updateAccount = async (
  id: number,
  dto: UpdateAccountDto,
): Promise<SuccessResponse<Account>> => {
  const { data } = await apiClient.patch<SuccessResponse<Account>>(
    `${BASE_URL}/${id}`,
    dto,
  );
  return data;
};

export const deleteAccount = async (
  id: number,
): Promise<SuccessResponse<null>> => {
  const { data } = await apiClient.delete<SuccessResponse<null>>(
    `${BASE_URL}/${id}`,
  );
  return data;
};

export const login = async (
  dto: LoginDto,
): Promise<SuccessResponse<LoginResponseData>> => {
  const { data } = await apiClient.post<SuccessResponse<LoginResponseData>>(
    `${BASE_URL}/login`,
    dto,
  );
  return data;
};

export const getAccountActivity = async (
  id: number,
  type?: AccountActivityType,
): Promise<SuccessResponse<AccountActivity>> => {
  const { data } = await apiClient.get<SuccessResponse<AccountActivity>>(
    `${BASE_URL}/${id}/activity`,
    { params: type ? { type } : undefined },
  );
  return data;
};

export const listAccountPurchaseRequests = async (
  id: number,
  dto: ListPurchaseRequestDto = {},
): Promise<SuccessResponse<PaginatedPurchaseRequests>> => {
  const { data } = await apiClient.post<
    SuccessResponse<PaginatedPurchaseRequests>
  >(`${BASE_URL}/${id}/purchase-requests`, dto);
  return data;
};

export const getAccountById = async (
  id: number,
): Promise<SuccessResponse<Account>> => {
  const { data } = await apiClient.get<SuccessResponse<Account>>(
    `${BASE_URL}/${id}`,
  );
  return data;
};

export const logout = async (): Promise<SuccessResponse<null>> => {
  const { data } = await apiClient.post<SuccessResponse<null>>(
    `${BASE_URL}/logout`,
  );
  return data;
};

export const getMe = async (): Promise<SuccessResponse<LoginResponseData>> => {
  const { data } = await apiClient.get<SuccessResponse<LoginResponseData>>(
    `${BASE_URL}/me`,
  );
  return data;
};