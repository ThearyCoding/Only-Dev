import { baseApi } from '@/app/baseApi';
import type {
  CertificateRecord,
  CertificatesListResponse,
  IssueCertificatePayload,
} from '@/features/certificates/types';

export const certificatesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getManageCertificates: builder.query<
      CertificatesListResponse,
      { page?: number; limit?: number; status?: string }
    >({
      query: (params) => ({
        url: '/certificates/manage',
        params,
      }),
      providesTags: ['Certificate'],
    }),
    issueCertificate: builder.mutation<CertificateRecord, IssueCertificatePayload>({
      query: (body) => ({
        url: '/certificates/issue',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Certificate'],
    }),
    revokeCertificate: builder.mutation<CertificateRecord, string>({
      query: (id) => ({
        url: `/certificates/${id}/revoke`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Certificate'],
    }),
  }),
});

export const {
  useGetManageCertificatesQuery,
  useIssueCertificateMutation,
  useRevokeCertificateMutation,
} = certificatesApi;
