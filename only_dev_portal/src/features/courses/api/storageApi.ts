import { baseApi } from '@/app/baseApi';

export type StorageFolder =
  | 'videos'
  | 'thumbnails'
  | 'avatars'
  | 'attachments'
  | 'resources'
  | 'images'
  | 'posts';

export interface PresignRequest {
  fileName: string;
  contentType: string;
  folder: StorageFolder;
  fileSizeBytes?: number;
}

export interface PresignResponse {
  upload_url: string;
  public_url: string;
  r2_key: string;
  expires_in_seconds: number;
}

export const storageApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    presignUpload: builder.mutation<PresignResponse, PresignRequest>({
      query: (body) => ({
        url: '/storage/presign',
        method: 'POST',
        body,
      }),
    }),
  }),
});

export const { usePresignUploadMutation } = storageApi;
