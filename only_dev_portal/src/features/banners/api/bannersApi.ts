import { baseApi } from '@/app/baseApi';
import type {
  Banner,
  CreateBannerRequest,
  UpdateBannerRequest,
} from '@/features/banners/types';

export const bannersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getManageBanners: builder.query<Banner[], void>({
      query: () => '/banners/manage',
      providesTags: ['Banner'],
    }),
    createBanner: builder.mutation<Banner, CreateBannerRequest>({
      query: (body) => ({
        url: '/banners',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Banner'],
    }),
    updateBanner: builder.mutation<Banner, UpdateBannerRequest>({
      query: ({ id, ...body }) => ({
        url: `/banners/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Banner'],
    }),
    deleteBanner: builder.mutation<{ success: boolean; message: string }, string>({
      query: (id) => ({
        url: `/banners/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Banner'],
    }),
  }),
});

export const {
  useGetManageBannersQuery,
  useCreateBannerMutation,
  useUpdateBannerMutation,
  useDeleteBannerMutation,
} = bannersApi;
