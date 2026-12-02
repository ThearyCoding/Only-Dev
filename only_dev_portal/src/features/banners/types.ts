export type BannerActionType = 'none' | 'course' | 'category' | 'webview' | 'route' | 'detail';

export interface Banner {
  _id: string;
  title?: string;
  description?: string;
  image_url: string;
  action_type: BannerActionType;
  target_id?: string;
  target_url?: string;
  order: number;
  is_active: boolean;
  created_at?: string;
}

export interface CreateBannerRequest {
  title?: string;
  description?: string;
  imageUrl: string;
  actionType: BannerActionType;
  targetId?: string;
  targetUrl?: string;
  order?: number;
  isActive?: boolean;
}

export interface UpdateBannerRequest {
  id: string;
  title?: string;
  description?: string;
  imageUrl?: string;
  actionType?: BannerActionType;
  targetId?: string;
  targetUrl?: string;
  order?: number;
  isActive?: boolean;
}
