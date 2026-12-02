import { baseApi } from '@/app/baseApi';
import type {
  ToggleBanRequest,
  UpdateUserPermissionsRequest,
  UpdateUserRoleRequest,
  UserRecord,
  UsersListResponse,
  UsersQueryParams,
} from '@/features/users/types';

export const usersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getUsers: builder.query<UsersListResponse, UsersQueryParams>({
      query: (params) => ({
        url: '/users',
        params,
      }),
      providesTags: ['User'],
    }),
    getUserById: builder.query<UserRecord, string>({
      query: (id) => `/users/${id}`,
      providesTags: ['User'],
    }),
    updateUserRole: builder.mutation<UserRecord, UpdateUserRoleRequest>({
      query: ({ id, role }) => ({
        url: `/users/${id}/role`,
        method: 'PATCH',
        body: { role },
      }),
      invalidatesTags: ['User'],
    }),
    updateCustomPermissions: builder.mutation<UserRecord, UpdateUserPermissionsRequest>({
      query: ({ id, customPermissions }) => ({
        url: `/users/${id}/permissions`,
        method: 'PATCH',
        body: { customPermissions },
      }),
      invalidatesTags: ['User'],
    }),
    toggleUserBan: builder.mutation<{ success: boolean; message: string }, ToggleBanRequest>({
      query: ({ id, isBanned }) => ({
        url: `/users/${id}/ban`,
        method: 'PATCH',
        body: { isBanned },
      }),
      invalidatesTags: ['User'],
    }),
  }),
});

export const {
  useGetUsersQuery,
  useGetUserByIdQuery,
  useUpdateUserRoleMutation,
  useUpdateCustomPermissionsMutation,
  useToggleUserBanMutation,
} = usersApi;
