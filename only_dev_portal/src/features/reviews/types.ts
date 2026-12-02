export interface ReviewRecord {
  _id: string;
  course_id?: {
    _id: string;
    title: string;
  } | null;
  user_id?: {
    _id: string;
    full_name: string;
    email: string;
    avatar_url?: string;
  } | null;
  rating: number;
  comment: string;
  status: 'published' | 'hidden';
  created_at?: string;
}

export interface ReviewsListResponse {
  reviews: ReviewRecord[];
  total: number;
  page: number;
  total_pages: number;
}
