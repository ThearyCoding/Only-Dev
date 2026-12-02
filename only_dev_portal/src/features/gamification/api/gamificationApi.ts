import { baseApi } from '@/app/baseApi';
import type { LeaderboardEntryRecord } from '@/features/gamification/types';

export const gamificationApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getLeaderboard: builder.query<LeaderboardEntryRecord[], number | void>({
      query: (limit = 5) => ({
        url: '/gamification/leaderboard',
        params: { limit },
      }),
    }),
  }),
});

export const { useGetLeaderboardQuery } = gamificationApi;
