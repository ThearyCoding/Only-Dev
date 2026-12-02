import { baseApi } from '@/app/baseApi';
import type {
  CreateQuizRequest,
  Quiz,
  UpdateQuizRequest,
} from '@/features/quizzes/types';

export const quizzesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getQuizzesByCourse: builder.query<Quiz[], string>({
      query: (courseId) => `/quizzes/course/${courseId}`,
      providesTags: ['Quiz'],
    }),
    getQuizForManagement: builder.query<Quiz, string>({
      query: (id) => `/quizzes/${id}/manage`,
      providesTags: (_res, _err, id) => [{ type: 'Quiz', id }],
    }),
    createQuiz: builder.mutation<Quiz, CreateQuizRequest>({
      query: (body) => ({
        url: '/quizzes',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Quiz'],
    }),
    updateQuiz: builder.mutation<Quiz, UpdateQuizRequest>({
      query: ({ id, ...body }) => ({
        url: `/quizzes/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_res, _err, { id }) => ['Quiz', { type: 'Quiz', id }],
    }),
    deleteQuiz: builder.mutation<{ success: boolean; message: string }, string>({
      query: (id) => ({
        url: `/quizzes/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Quiz'],
    }),
    getQuizStats: builder.query<
      {
        total_attempts: number;
        passed_count: number;
        pass_rate_percent: number;
        average_score_percent: number;
      },
      string
    >({
      query: (id) => `/quizzes/${id}/stats`,
    }),
  }),
});

export const {
  useGetQuizzesByCourseQuery,
  useGetQuizForManagementQuery,
  useLazyGetQuizForManagementQuery,
  useCreateQuizMutation,
  useUpdateQuizMutation,
  useDeleteQuizMutation,
  useLazyGetQuizStatsQuery,
} = quizzesApi;
