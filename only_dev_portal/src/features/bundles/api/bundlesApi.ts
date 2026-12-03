import { baseApi } from '@/app/baseApi';
import type {
  BundleRecord,
  BundlesListResponse,
  CreateBundlePayload,
} from '@/features/bundles/types';

export const bundlesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getManageBundles: builder.query<BundlesListResponse, { page?: number; limit?: number }>({
      query: (params) => ({
        url: '/bundles/manage',
        params,
      }),
      providesTags: ['Bundle'],
    }),
    createBundle: builder.mutation<BundleRecord, CreateBundlePayload>({
      query: (body) => ({
        url: '/bundles',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Bundle'],
    }),
    toggleBundlePublish: builder.mutation<BundleRecord, string>({
      query: (id) => ({
        url: `/bundles/${id}/publish`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Bundle'],
    }),
    deleteBundle: builder.mutation<{ deleted: boolean }, string>({
      query: (id) => ({
        url: `/bundles/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Bundle'],
    }),
  }),
});

export const {
  useGetManageBundlesQuery,
  useCreateBundleMutation,
  useToggleBundlePublishMutation,
  useDeleteBundleMutation,
} = bundlesApi;
