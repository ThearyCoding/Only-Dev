import { baseApi } from '@/app/baseApi';

export interface RecentEnrollmentItem {
  _id: string;
  enrollment_type: string;
  status: string;
  enrolled_at: string;
  user_id?: { _id: string; full_name: string; email: string } | null;
  course_id?: { _id: string; title: string } | null;
}

export interface AnalyticsOverview {
  total_users: number;
  total_courses: number;
  published_courses: number;
  draft_courses: number;
  active_enrollments: number;
  completed_enrollments: number;
  total_revenue_usd: number;
  recent_enrollments: RecentEnrollmentItem[];
}

export const analyticsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAnalyticsOverview: builder.query<AnalyticsOverview, void>({
      query: () => '/analytics/overview',
      providesTags: ['Analytics', 'Enrollment', 'Course', 'User'],
    }),
  }),
});

export const { useGetAnalyticsOverviewQuery } = analyticsApi;
