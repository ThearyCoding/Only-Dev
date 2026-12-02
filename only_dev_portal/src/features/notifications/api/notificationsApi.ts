import { baseApi } from '@/app/baseApi';
import type {
  NotificationLogRecord,
  NotificationLogsResponse,
  SendNotificationPayload,
} from '@/features/notifications/types';

export const notificationsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getNotificationLogs: builder.query<
      NotificationLogsResponse,
      { page?: number; limit?: number }
    >({
      query: (params) => ({
        url: '/notifications',
        params,
      }),
      providesTags: ['Notification'],
    }),
    sendNotification: builder.mutation<NotificationLogRecord, SendNotificationPayload>({
      query: (body) => ({
        url: '/notifications/send',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Notification'],
    }),
  }),
});

export const { useGetNotificationLogsQuery, useSendNotificationMutation } = notificationsApi;
