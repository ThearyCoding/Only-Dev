import { baseApi } from '@/app/baseApi';
import type {
  EnrollmentRecord,
  EnrollmentsListResponse,
  EnrollmentsQueryParams,
  GrantEnrollmentRequest,
} from '@/features/enrollments/types';

export const enrollmentsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getManageEnrollments: builder.query<EnrollmentsListResponse, EnrollmentsQueryParams>({
      query: (params) => ({
        url: '/enrollments/manage',
        params,
      }),
      providesTags: ['Enrollment'],
    }),
    grantEnrollment: builder.mutation<EnrollmentRecord, GrantEnrollmentRequest>({
      query: (body) => ({
        url: '/enrollments/grant',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Enrollment', 'Analytics'],
    }),
    revokeEnrollment: builder.mutation<EnrollmentRecord, string>({
      query: (id) => ({
        url: `/enrollments/${id}/revoke`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Enrollment', 'Analytics'],
    }),
  }),
});

export const {
  useGetManageEnrollmentsQuery,
  useGrantEnrollmentMutation,
  useRevokeEnrollmentMutation,
} = enrollmentsApi;
