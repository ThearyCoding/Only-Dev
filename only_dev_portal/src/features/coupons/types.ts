export interface CouponRecord {
  _id: string;
  code: string;
  discount_percent: number;
  course_id?: {
    _id: string;
    title: string;
  } | null;
  max_uses?: number;
  used_count: number;
  expires_at?: string;
  is_active: boolean;
  created_at: string;
}

export interface CouponsListResponse {
  coupons: CouponRecord[];
  total: number;
  page: number;
  total_pages: number;
}

export interface CreateCouponPayload {
  code: string;
  discountPercent: number;
  courseId?: string;
  maxUses?: number;
  expiresAt?: string;
}
