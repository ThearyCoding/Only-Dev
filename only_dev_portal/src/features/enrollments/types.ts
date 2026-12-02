export interface EnrollmentRecord {
  _id: string;
  user_id?: {
    _id: string;
    full_name: string;
    email: string;
    avatar_url?: string;
  } | null;
  course_id?: {
    _id: string;
    title: string;
    price?: number;
    currency?: string;
  } | null;
  enrollment_type: string;
  status: string;
  enrolled_at: string;
}

export interface EnrollmentsListResponse {
  enrollments: EnrollmentRecord[];
  total: number;
  page: number;
  total_pages: number;
}

export interface EnrollmentsQueryParams {
  page?: number;
  limit?: number;
  status?: string;
}

export interface GrantEnrollmentRequest {
  userId: string;
  courseId: string;
}
