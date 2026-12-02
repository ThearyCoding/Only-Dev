export interface Category {
  _id: string;
  title: string;
  slug: string;
  image_url: string;
  blur_hash?: string;
  order: number;
  is_active: boolean;
  created_at?: string;
}

export interface CreateCategoryRequest {
  title: string;
  slug?: string;
  imageUrl: string;
  order?: number;
  isActive?: boolean;
}

export interface UpdateCategoryRequest {
  id: string;
  title?: string;
  slug?: string;
  imageUrl?: string;
  order?: number;
  isActive?: boolean;
}
