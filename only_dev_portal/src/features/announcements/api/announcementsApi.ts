import { baseApi } from '@/app/baseApi';
import type {
  AnnouncementRecord,
  AnnouncementsListResponse,
  CreateAnnouncementPayload,
} from '@/features/announcements/types';

export const announcementsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getManageAnnouncements: builder.query<
      AnnouncementsListResponse,
      { page?: number; limit?: number; courseId?: string }
    >({
      query: (params) => ({
        url: '/announcements/manage',
        params,
      }),
      providesTags: ['Announcement'],
    }),
    createAnnouncement: builder.mutation<AnnouncementRecord, CreateAnnouncementPayload>({
      query: (body) => ({
        url: '/announcements',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Announcement'],
    }),
    deleteAnnouncement: builder.mutation<{ deleted: boolean }, string>({
      query: (id) => ({
        url: `/announcements/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Announcement'],
    }),
  }),
});

export const {
  useGetManageAnnouncementsQuery,
  useCreateAnnouncementMutation,
  useDeleteAnnouncementMutation,
} = announcementsApi;
