import { baseApi } from '@/app/baseApi';
import { setCredentials, setUser } from '@/features/auth/authSlice';
import type {
  LoginRequest,
  LoginResponse,
  PortalUser,
  UpdateProfileRequest,
} from '@/features/auth/types';

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation<LoginResponse, LoginRequest>({
      query: (body) => ({
        url: '/auth/login',
        method: 'POST',
        body,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled;
        dispatch(
          setCredentials({
            user: data.user,
            accessToken: data.access_token,
            refreshToken: data.refresh_token,
          }),
        );
      },
    }),
    getMe: builder.query<PortalUser, void>({
      query: () => '/auth/me',
      providesTags: ['Me'],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setUser(data));
        } catch {
          // Handled by baseQueryWithReauth
        }
      },
    }),
    updateMyProfile: builder.mutation<PortalUser, UpdateProfileRequest>({
      query: (body) => ({
        url: '/users/me',
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Me'],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled;
        dispatch(setUser(data));
      },
    }),
  }),
});

export const { useLoginMutation, useGetMeQuery, useUpdateMyProfileMutation } = authApi;
