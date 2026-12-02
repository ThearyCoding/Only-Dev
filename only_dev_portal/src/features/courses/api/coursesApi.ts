import { baseApi } from '@/app/baseApi';
import type {
  Course,
  CourseSection,
  CoursesManageResponse,
  CoursesQueryParams,
  CreateCourseRequest,
  LessonRequest,
  SectionRequest,
  UpdateCourseRequest,
  VideoStatusResponse,
} from '@/features/courses/types';

export const coursesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getManageCourses: builder.query<CoursesManageResponse, CoursesQueryParams>({
      query: (params) => ({
        url: '/courses/manage',
        params,
      }),
      providesTags: ['Course'],
    }),
    getCourseDetail: builder.query<Course, string>({
      query: (id) => `/courses/${id}`,
      providesTags: (_res, _err, id) => [{ type: 'Course', id }, 'Section', 'Lesson'],
    }),
    createCourse: builder.mutation<Course, CreateCourseRequest>({
      query: (body) => ({
        url: '/courses',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Course'],
    }),
    updateCourse: builder.mutation<Course, UpdateCourseRequest>({
      query: ({ id, ...body }) => ({
        url: `/courses/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_res, _err, { id }) => ['Course', { type: 'Course', id }],
    }),
    publishCourse: builder.mutation<Course, string>({
      query: (id) => ({
        url: `/courses/${id}/publish`,
        method: 'PATCH',
      }),
      invalidatesTags: (_res, _err, id) => ['Course', { type: 'Course', id }],
    }),
    deleteCourse: builder.mutation<{ success: boolean; message: string }, string>({
      query: (id) => ({
        url: `/courses/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Course'],
    }),
    addSection: builder.mutation<CourseSection, SectionRequest>({
      query: ({ courseId, ...body }) => ({
        url: `/courses/${courseId}/sections`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Section', 'Course'],
    }),
    updateSection: builder.mutation<CourseSection, SectionRequest>({
      query: ({ sectionId, ...body }) => ({
        url: `/courses/sections/${sectionId}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Section', 'Course'],
    }),
    deleteSection: builder.mutation<{ success: boolean; message: string }, string>({
      query: (sectionId) => ({
        url: `/courses/sections/${sectionId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Section', 'Course'],
    }),
    addLesson: builder.mutation<CourseSection, LessonRequest>({
      query: ({ sectionId, ...body }) => ({
        url: `/courses/sections/${sectionId}/lessons`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Lesson', 'Section', 'Course'],
    }),
    updateLesson: builder.mutation<CourseSection, LessonRequest>({
      query: ({ sectionId, lessonId, ...body }) => ({
        url: `/courses/sections/${sectionId}/lessons/${lessonId}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Lesson', 'Section', 'Course'],
    }),
    deleteLesson: builder.mutation<
      { success: boolean; message: string },
      { sectionId: string; lessonId: string }
    >({
      query: ({ sectionId, lessonId }) => ({
        url: `/courses/sections/${sectionId}/lessons/${lessonId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Lesson', 'Section', 'Course'],
    }),
    processLessonVideo: builder.mutation<{ status: string }, string>({
      query: (lessonId) => ({
        url: `/lessons/${lessonId}/video/process`,
        method: 'POST',
      }),
      invalidatesTags: ['Lesson'],
    }),
    getLessonVideoStatus: builder.query<VideoStatusResponse, string>({
      query: (lessonId) => `/lessons/${lessonId}/video/status`,
    }),
  }),
});

export const {
  useGetManageCoursesQuery,
  useGetCourseDetailQuery,
  useCreateCourseMutation,
  useUpdateCourseMutation,
  usePublishCourseMutation,
  useDeleteCourseMutation,
  useAddSectionMutation,
  useUpdateSectionMutation,
  useDeleteSectionMutation,
  useAddLessonMutation,
  useUpdateLessonMutation,
  useDeleteLessonMutation,
  useProcessLessonVideoMutation,
  useLazyGetLessonVideoStatusQuery,
} = coursesApi;
