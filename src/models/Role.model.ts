

export type PermissionName = string; // Remplacez par votre enum si vous en avez un

export interface CreateRoleRequest {
  name: string;
  permissions: PermissionName[];
}

export interface UpdateRoleRequest {
  name?: string;
  permissions?: PermissionName[];
}

export interface RoleResponse {
  id: number;
  name: string;
  permissions: PermissionName[];
  createdAt?: string;
  updatedAt?: string;
}
