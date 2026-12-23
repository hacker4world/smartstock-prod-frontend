export interface AccountRole {
  id: number;
  name: string;
  permissions?: { id: number; name: string }[];
}

export interface Account {
  id: number;
  firstname: string;
  lastname: string;
  username: string;
  role: AccountRole | null; // changed from AccountRole (string) to object
  confirmed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateAccountDto {
  firstname?: string;
  lastname?: string;
  username?: string;
  roleId?: number | null; // changed from role?: AccountRole
}

export interface AccountFilters {
  roleId?: number; // changed from role?: AccountRole
  username?: string;
  firstname?: string;
  lastname?: string;
  confirmed?: boolean;
}

export type AccountAdvancedFilterKey =
  | "firstname"
  | "lastname"
  | "username"
  | "roleId";

export type AccountFilterLabels = Partial<
  Record<AccountAdvancedFilterKey, string>
>;

export interface CreateAccountDto {
  firstname: string;
  lastname: string;
  username: string;
  password: string;
}

export interface ListAccountDto {
  page?: number;
  pageSize?: number;
  filters?: AccountFilters;
}

export interface SuccessResponse<T> {
  message: string;
  data: T;
}

export interface PaginatedAccounts {
  items: Account[];
  total: number;
  page: number;
  pageSize: number;
}

export interface LoginDto {
  username: string;
  password: string;
}

export interface LoginResponseData {
  account: Account;
  token: string;
}

export const ACCOUNT_ACTIVITY_TYPES = [
  "imports",
  "exports",
  "requests",
  "returns",
  "constructionSites",
] as const;

export type AccountActivityType = (typeof ACCOUNT_ACTIVITY_TYPES)[number];

export type AccountActivityCounts = Record<AccountActivityType, number>;

export interface AccountActivity {
  imports: any[]; // Replace 'any' with Import model if available
  exports: any[]; // Replace 'any' with Export model if available
  requests: any[]; // Replace 'any' with ProductRequest model if available
  returns: any[]; // Replace 'any' with Return model if available
  constructionSites: any[]; // Replace 'any' with ConstructionSite model if available
  counts: AccountActivityCounts;
}
