export interface UserRecord {
  _id: string;
  email: string;
  full_name: string;
  role: string;
  custom_permissions: string[];
  avatar_url?: string;
  headline?: string;
  is_active: boolean;
  created_at?: string;
}

export interface UsersListResponse {
  users: UserRecord[];
  total: number;
  page: number;
  total_pages: number;
}

export interface UsersQueryParams {
  page?: number;
  limit?: number;
  role?: string;
  search?: string;
}

export interface UpdateUserRoleRequest {
  id: string;
  role: string;
}

export interface UpdateUserPermissionsRequest {
  id: string;
  customPermissions: string[];
}

export interface ToggleBanRequest {
  id: string;
  isBanned: boolean;
}
