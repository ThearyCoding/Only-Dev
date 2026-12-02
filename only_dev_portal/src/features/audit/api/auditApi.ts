import { baseApi } from '@/app/baseApi';
import type { AuditLogsListResponse } from '@/features/audit/types';

export const auditApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAuditLogs: builder.query<
      AuditLogsListResponse,
      { page?: number; limit?: number; resourceType?: string }
    >({
      query: (params) => ({
        url: '/audit-logs',
        params,
      }),
      providesTags: ['AuditLog'],
    }),
  }),
});

export const { useGetAuditLogsQuery } = auditApi;
