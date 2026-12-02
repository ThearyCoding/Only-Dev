import { baseApi } from '@/app/baseApi';
import type { DiscussionRecord, DiscussionsListResponse } from '@/features/discussions/types';

export const discussionsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getManageDiscussions: builder.query<
      DiscussionsListResponse,
      { page?: number; limit?: number; resolved?: string }
    >({
      query: (params) => ({
        url: '/discussions/manage',
        params,
      }),
      providesTags: ['Discussion'],
    }),
    replyDiscussion: builder.mutation<DiscussionRecord, { id: string; body: string }>({
      query: ({ id, body }) => ({
        url: `/discussions/${id}/reply`,
        method: 'POST',
        body: { body },
      }),
      invalidatesTags: ['Discussion'],
    }),
    toggleDiscussionResolved: builder.mutation<DiscussionRecord, string>({
      query: (id) => ({
        url: `/discussions/${id}/resolve`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Discussion'],
    }),
    deleteDiscussion: builder.mutation<{ deleted: boolean }, string>({
      query: (id) => ({
        url: `/discussions/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Discussion'],
    }),
  }),
});

export const {
  useGetManageDiscussionsQuery,
  useReplyDiscussionMutation,
  useToggleDiscussionResolvedMutation,
  useDeleteDiscussionMutation,
} = discussionsApi;
