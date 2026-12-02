import { baseApi } from '@/app/baseApi';
import type { ReviewRecord, ReviewsListResponse } from '@/features/reviews/types';

export const reviewsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getManageReviews: builder.query<
      ReviewsListResponse,
      { page?: number; limit?: number; status?: string; courseId?: string }
    >({
      query: (params) => ({
        url: '/reviews/manage',
        params,
      }),
      providesTags: ['Review'],
    }),
    moderateReview: builder.mutation<
      ReviewRecord,
      { id: string; status: 'published' | 'hidden' }
    >({
      query: ({ id, status }) => ({
        url: `/reviews/${id}/moderate`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: ['Review', 'Course'],
    }),
    deleteReview: builder.mutation<{ success: boolean; message: string }, string>({
      query: (id) => ({
        url: `/reviews/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Review', 'Course'],
    }),
  }),
});

export const {
  useGetManageReviewsQuery,
  useModerateReviewMutation,
  useDeleteReviewMutation,
} = reviewsApi;
