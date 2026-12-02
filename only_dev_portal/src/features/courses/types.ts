export type CourseLevel = 'beginner' | 'intermediate' | 'advanced' | 'all_levels';
export type CourseStatus = 'draft' | 'pending_approval' | 'published' | 'archived';
export type LessonType = 'video' | 'article' | 'quiz' | 'resource';

export interface LessonVideo {
  source?: string;
  raw_url?: string;
  hls_url?: string;
  duration_seconds?: number;
  thumbnail_url?: string;
  status?: 'uploaded' | 'processing' | 'ready' | 'failed';
  error_message?: string;
}

export interface LessonArticle {
  content_markdown?: string;
  read_time_minutes?: number;
}

export interface CourseLesson {
  _id: string;
  title: string;
  type: LessonType;
  order: number;
  is_free_preview: boolean;
  video?: LessonVideo;
  article?: LessonArticle;
  quiz_id?: string;
}

export interface CourseSection {
  _id: string;
  course_id: string;
  title: string;
  learning_objective?: string;
  order: number;
  lessons: CourseLesson[];
}

export interface CourseInstructor {
  _id: string;
  full_name: string;
  avatar_url?: string;
  headline?: string;
}

export interface Course {
  _id: string;
  title: string;
  slug: string;
  short_description?: string;
  description: string;
  thumbnail_url: string;
  level: CourseLevel;
  category: string;
  tags?: string[];
  price: number;
  currency?: 'USD' | 'KHR';
  discount_percentage?: number;
  status: CourseStatus;
  total_lessons?: number;
  total_duration_seconds?: number;
  enrollment_counts?: number;
  instructor_id?: CourseInstructor | string;
  sections?: CourseSection[];
  created_at?: string;
}

export interface CoursesManageResponse {
  courses: Course[];
  total: number;
  page: number;
  total_pages: number;
}

export interface CoursesQueryParams {
  page?: number;
  limit?: number;
  status?: string;
  category?: string;
  level?: string;
  search?: string;
}

export interface CreateCourseRequest {
  title: string;
  shortDescription?: string;
  description: string;
  thumbnailUrl: string;
  level: CourseLevel;
  category: string;
  tags?: string[];
  price: number;
  currency?: 'USD' | 'KHR';
}

export interface UpdateCourseRequest extends Partial<CreateCourseRequest> {
  id: string;
  status?: CourseStatus;
}

export interface SectionRequest {
  courseId?: string;
  sectionId?: string;
  title: string;
  learningObjective?: string;
  order?: number;
}

export interface LessonRequest {
  sectionId: string;
  lessonId?: string;
  title: string;
  type: LessonType;
  order?: number;
  isFreePreview?: boolean;
  video?: {
    source?: string;
    rawUrl?: string;
    hlsUrl?: string;
    durationSeconds?: number;
    thumbnailUrl?: string;
  };
  article?: {
    contentMarkdown?: string;
    readTimeMinutes?: number;
  };
  quizId?: string;
}

export interface VideoStatusResponse {
  lecture_id: string;
  status: string;
  hls_url: string | null;
  thumbnail_url: string | null;
  duration_seconds: number;
  error_message: string | null;
}
