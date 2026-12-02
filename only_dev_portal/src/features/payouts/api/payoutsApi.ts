import { baseApi } from '@/app/baseApi';
import type {
  EarningsSummary,
  PayoutRecord,
  PayoutsListResponse,
  PayoutsQueryParams,
  RequestPayoutPayload,
  UpdatePayoutStatusPayload,
} from '@/features/payouts/types';

export const payoutsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getEarningsSummary: builder.query<EarningsSummary, void>({
      query: () => '/payouts/summary',
      providesTags: ['Payout'],
    }),
    getPayouts: builder.query<PayoutsListResponse, PayoutsQueryParams>({
      query: (params) => ({
        url: '/payouts',
        params,
      }),
      providesTags: ['Payout'],
    }),
    requestPayout: builder.mutation<PayoutRecord, RequestPayoutPayload>({
      query: (body) => ({
        url: '/payouts/request',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Payout'],
    }),
    updatePayoutStatus: builder.mutation<PayoutRecord, UpdatePayoutStatusPayload>({
      query: ({ id, ...body }) => ({
        url: `/payouts/${id}/status`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Payout'],
    }),
  }),
});

export const {
  useGetEarningsSummaryQuery,
  useGetPayoutsQuery,
  useRequestPayoutMutation,
  useUpdatePayoutStatusMutation,
} = payoutsApi;
