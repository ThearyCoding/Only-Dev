export interface SocialLinks {
  website?: string;
  linkedin?: string;
  github?: string;
  youtube?: string;
}

export interface PortalUser {
  id?: string;
  _id?: string;
  email: string;
  full_name: string;
  role: string;
  custom_permissions?: string[];
  avatar_url?: string;
  headline?: string;
  bio?: string;
  phone_number?: string;
  social_links?: SocialLinks;
  is_active?: boolean;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: PortalUser;
  access_token: string;
  refresh_token: string;
}

export interface RefreshResponse {
  access_token: string;
  refresh_token?: string;
}

export interface UpdateProfileRequest {
  fullName?: string;
  headline?: string;
  bio?: string;
  phoneNumber?: string;
  avatarUrl?: string;
  socialLinks?: SocialLinks;
}
