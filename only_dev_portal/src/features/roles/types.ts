export interface PermissionDefinition {
  key: string;
  category: string;
  name: string;
  description: string;
}

export interface Role {
  _id: string;
  name: string;
  display_name: string;
  description?: string;
  permissions: string[];
  is_system: boolean;
  created_at?: string;
}

export interface CreateRoleRequest {
  name: string;
  displayName: string;
  description?: string;
  permissions: string[];
}

export interface UpdateRoleRequest {
  id: string;
  displayName?: string;
  description?: string;
  permissions?: string[];
}
