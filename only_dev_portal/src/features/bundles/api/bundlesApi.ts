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
    getBundleById: builder.query<BundleRecord, string>({
      query: (id) => `/bundles/${id}`,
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
    updateBundle: builder.mutation<
      BundleRecord,
      { id: string; body: Partial<CreateBundlePayload> }
    >({
      query: ({ id, body }) => ({
        url: `/bundles/${id}`,
        method: 'PATCH',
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
  useGetBundleByIdQuery,
  useCreateBundleMutation,
  useUpdateBundleMutation,
  useToggleBundlePublishMutation,
  useDeleteBundleMutation,
} = bundlesApi;
