import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import { logout, setCredentials } from '@/features/auth/authSlice';
import type { RefreshResponse } from '@/features/auth/types';
import type { ApiEnvelope } from '@/lib/types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1';

interface AuthStateSlice {
  auth: {
    accessToken: string | null;
    refreshToken: string | null;
  };
}

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as AuthStateSlice).auth.accessToken;
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

function unwrapEnvelope(data: unknown): unknown {
  if (
    data &&
    typeof data === 'object' &&
    'success' in data &&
    'data' in data
  ) {
    return (data as ApiEnvelope<unknown>).data;
  }
  return data;
}

let refreshPromise: Promise<boolean> | null = null;

const baseQueryWithReauth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extraOptions,
) => {
  let result = await rawBaseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401) {
    const refreshToken = (api.getState() as AuthStateSlice).auth.refreshToken;

    if (!refreshToken) {
      api.dispatch(logout());
      return result;
    }

    if (!refreshPromise) {
      refreshPromise = (async () => {
        try {
          const refreshResult = await rawBaseQuery(
            {
              url: '/auth/refresh',
              method: 'POST',
              body: { refreshToken },
            },
            api,
            extraOptions,
          );

          if (refreshResult.data) {
            const payload = unwrapEnvelope(refreshResult.data) as RefreshResponse;
            if (payload?.access_token) {
              api.dispatch(
                setCredentials({
                  accessToken: payload.access_token,
                  refreshToken: payload.refresh_token,
                }),
              );
              return true;
            }
          }
          api.dispatch(logout());
          return false;
        } catch {
          api.dispatch(logout());
          return false;
        } finally {
          refreshPromise = null;
        }
      })();
    }

    const refreshed = await refreshPromise;
    if (refreshed) {
      result = await rawBaseQuery(args, api, extraOptions);
    }
  }

  if (result.data !== undefined) {
    return { ...result, data: unwrapEnvelope(result.data) };
  }

  return result;
};

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Me', 'Course', 'Section', 'Lesson', 'Quiz', 'User', 'Role', 'Enrollment', 'Analytics', 'Category', 'Banner', 'Payout', 'Notification', 'Review', 'Certificate', 'Discussion', 'AuditLog', 'Coupon', 'Announcement', 'Bundle'],
  endpoints: () => ({}),
});
