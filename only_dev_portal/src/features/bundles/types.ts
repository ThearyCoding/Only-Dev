export interface BundleCourseRef {
  _id: string;
  title: string;
  price?: number;
}

export interface BundleRecord {
  _id: string;
  title: string;
  description: string;
  thumbnail_url?: string;
  course_ids: BundleCourseRef[];
  price: number;
  discount_percent: number;
  is_published: boolean;
  enrolled_count?: number;
  created_at: string;
}

export interface BundlesListResponse {
  bundles: BundleRecord[];
  total: number;
  page: number;
  total_pages: number;
}

export interface CreateBundlePayload {
  title: string;
  description: string;
  courseIds: string[];
  price: number;
  discountPercent?: number;
  isPublished?: boolean;
}
