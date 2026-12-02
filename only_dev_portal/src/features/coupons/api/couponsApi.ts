import { baseApi } from '@/app/baseApi';
import type {
  CouponRecord,
  CouponsListResponse,
  CreateCouponPayload,
} from '@/features/coupons/types';

export const couponsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getManageCoupons: builder.query<
      CouponsListResponse,
      { page?: number; limit?: number; active?: string }
    >({
      query: (params) => ({
        url: '/coupons/manage',
        params,
      }),
      providesTags: ['Coupon'],
    }),
    createCoupon: builder.mutation<CouponRecord, CreateCouponPayload>({
      query: (body) => ({
        url: '/coupons',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Coupon'],
    }),
    toggleCoupon: builder.mutation<CouponRecord, string>({
      query: (id) => ({
        url: `/coupons/${id}/toggle`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Coupon'],
    }),
    deleteCoupon: builder.mutation<{ deleted: boolean }, string>({
      query: (id) => ({
        url: `/coupons/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Coupon'],
    }),
  }),
});

export const {
  useGetManageCouponsQuery,
  useCreateCouponMutation,
  useToggleCouponMutation,
  useDeleteCouponMutation,
} = couponsApi;
