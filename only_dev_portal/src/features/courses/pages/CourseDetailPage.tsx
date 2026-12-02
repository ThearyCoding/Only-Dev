import {
  ArrowLeft,
  CheckCircle,
  FileText,
  Film,
  HelpCircle,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { PageHeader } from '@/components/shared/PageHeader';
import { PermissionGate } from '@/components/shared/PermissionGate';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  useDeleteLessonMutation,
  useDeleteSectionMutation,
  useGetCourseDetailQuery,
  useLazyGetLessonVideoStatusQuery,
  useProcessLessonVideoMutation,
  usePublishCourseMutation,
} from '@/features/courses/api/coursesApi';
import { LessonFormDialog } from '@/features/courses/components/LessonFormDialog';
import { SectionFormDialog } from '@/features/courses/components/SectionFormDialog';
import type { CourseLesson, CourseSection, LessonType } from '@/features/courses/types';
import { useGetQuizzesByCourseQuery } from '@/features/quizzes/api/quizzesApi';
import { PERMISSIONS } from '@/lib/permissions';

function LessonIcon({ type }: { type: LessonType }) {
  switch (type) {
    case 'video':
      return <Film className="h-4 w-4 text-primary shrink-0" />;
    case 'quiz':
      return <HelpCircle className="h-4 w-4 text-amber-500 shrink-0" />;
    default:
      return <FileText className="h-4 w-4 text-muted-foreground shrink-0" />;
  }
}

export function CourseDetailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { data: course, isLoading } = useGetCourseDetailQuery(id, { skip: !id });
  const { data: courseQuizzes = [] } = useGetQuizzesByCourseQuery(id, { skip: !id });

  const [publishCourse, { isLoading: isPublishing }] = usePublishCourseMutation();
  const [deleteSection, { isLoading: isDeletingSection }] = useDeleteSectionMutation();
  const [deleteLesson, { isLoading: isDeletingLesson }] = useDeleteLessonMutation();
  const [processVideo] = useProcessLessonVideoMutation();
  const [fetchVideoStatus] = useLazyGetLessonVideoStatusQuery();

  const [sectionDialog, setSectionDialog] = useState<{
    open: boolean;
    section: CourseSection | null;
  }>({ open: false, section: null });
  const [lessonDialog, setLessonDialog] = useState<{
    open: boolean;
    sectionId: string;
    lesson: CourseLesson | null;
  }>({ open: false, sectionId: '', lesson: null });

  const [deletingSection, setDeletingSection] = useState<CourseSection | null>(null);
  const [deletingLesson, setDeletingLesson] = useState<{
    sectionId: string;
    lesson: CourseLesson;
  } | null>(null);

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="space-y-4">
        <Link to="/courses" className="inline-flex items-center gap-1 text-sm hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to Courses
        </Link>
        <Card>
          <CardHeader>
            <CardTitle>Course not found</CardTitle>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const handlePublish = async () => {
    try {
      await publishCourse(course._id).unwrap();
      toast.success('Course published to catalog');
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to publish';
      toast.error(message);
    }
  };

  const handleReprocessVideo = async (lessonId: string) => {
    try {
      await processVideo(lessonId).unwrap();
      toast.success('Queued HLS video processing');
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ||
        'Failed to queue video processing';
      toast.error(message);
    }
  };

  const handleCheckVideoStatus = async (lessonId: string) => {
    try {
      const res = await fetchVideoStatus(lessonId).unwrap();
      toast.info(`Video status: ${res.status}`);
    } catch {
      toast.error('Could not check video status');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link to="/courses" className="inline-flex items-center gap-1 hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Courses
        </Link>
        <span>/</span>
        <span className="truncate text-foreground">{course.title}</span>
      </div>

      <PageHeader
        title={course.title}
        description={`${course.category} · ${course.level} · ${course.total_lessons ?? 0} lessons`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={course.status} />
            <PermissionGate
              permission={[PERMISSIONS.COURSES_UPDATE_OWN, PERMISSIONS.COURSES_UPDATE_ANY]}
            >
              <Button variant="outline" size="sm" asChild>
                <Link to={`/courses/${course._id}/edit`}>
                  <Pencil className="h-4 w-4" />
                  Edit Details
                </Link>
              </Button>
            </PermissionGate>
            {course.status !== 'published' && (
              <PermissionGate permission={PERMISSIONS.COURSES_PUBLISH}>
                <Button size="sm" onClick={handlePublish} disabled={isPublishing}>
                  {isPublishing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle className="h-4 w-4" />
                  )}
                  Publish
                </Button>
              </PermissionGate>
            )}
          </div>
        }
      />

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Curriculum Sections</h2>
        <PermissionGate
          permission={[PERMISSIONS.COURSES_UPDATE_OWN, PERMISSIONS.COURSES_UPDATE_ANY]}
        >
          <Button
            size="sm"
            onClick={() => setSectionDialog({ open: true, section: null })}
          >
            <Plus className="h-4 w-4" />
            Add Section
          </Button>
        </PermissionGate>
      </div>

      {!course.sections || course.sections.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No sections yet. Click <strong>Add Section</strong> to start building your curriculum.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {course.sections.map((section, idx) => (
            <Card key={section._id}>
              <CardHeader className="flex flex-row items-start justify-between gap-4 pb-3">
                <div>
                  <CardTitle className="text-base">
                    Section {idx + 1}: {section.title}
                  </CardTitle>
                  {section.learning_objective && (
                    <CardDescription>{section.learning_objective}</CardDescription>
                  )}
                </div>
                <PermissionGate
                  permission={[PERMISSIONS.COURSES_UPDATE_OWN, PERMISSIONS.COURSES_UPDATE_ANY]}
                >
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setLessonDialog({ open: true, sectionId: section._id, lesson: null })
                      }
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Lesson
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setSectionDialog({ open: true, section })}
                      aria-label="Edit section"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setDeletingSection(section)}
                      aria-label="Delete section"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </PermissionGate>
              </CardHeader>
              <CardContent className="space-y-2">
                {section.lessons.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-2">No lessons in this section.</p>
                ) : (
                  section.lessons.map((lesson, lessonIdx) => (
                    <div
                      key={lesson._id}
                      className="flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-center sm:justify-between bg-muted/20"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <LessonIcon type={lesson.type} />
                        <span className="text-sm font-medium truncate">
                          {lessonIdx + 1}. {lesson.title}
                        </span>
                        {lesson.is_free_preview && (
                          <Badge variant="outline" className="text-[10px]">
                            Free Preview
                          </Badge>
                        )}
                        {lesson.type === 'video' && lesson.video?.status && (
                          <StatusBadge status={lesson.video.status} />
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {lesson.type === 'video' && lesson.video?.raw_url && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleCheckVideoStatus(lesson._id)}
                              title="Check HLS status"
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                              Status
                            </Button>
                            {lesson.video.status !== 'ready' && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleReprocessVideo(lesson._id)}
                              >
                                Process HLS
                              </Button>
                            )}
                          </>
                        )}
                        <PermissionGate
                          permission={[
                            PERMISSIONS.COURSES_UPDATE_OWN,
                            PERMISSIONS.COURSES_UPDATE_ANY,
                          ]}
                        >
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              setLessonDialog({
                                open: true,
                                sectionId: section._id,
                                lesson,
                              })
                            }
                            aria-label="Edit lesson"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() =>
                              setDeletingLesson({ sectionId: section._id, lesson })
                            }
                            aria-label="Delete lesson"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </PermissionGate>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <SectionFormDialog
        open={sectionDialog.open}
        onOpenChange={(open) => setSectionDialog((prev) => ({ ...prev, open }))}
        courseId={course._id}
        section={sectionDialog.section}
      />

      <LessonFormDialog
        open={lessonDialog.open}
        onOpenChange={(open) => setLessonDialog((prev) => ({ ...prev, open }))}
        courseId={course._id}
        sectionId={lessonDialog.sectionId}
        lesson={lessonDialog.lesson}
      />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base">Course &amp; Section Quizzes</CardTitle>
            <CardDescription>
              Assessments attached to this course, its sections, or individual lessons.
            </CardDescription>
          </div>
          <PermissionGate permission={PERMISSIONS.QUIZZES_MANAGE_OWN}>
            <Button size="sm" variant="outline" asChild>
              <Link to={`/quizzes/new?courseId=${course._id}`}>
                <Plus className="h-4 w-4" />
                Add Quiz
              </Link>
            </Button>
          </PermissionGate>
        </CardHeader>
        <CardContent className="space-y-2">
          {courseQuizzes.length === 0 ? (
            <p className="text-xs text-muted-foreground">No quizzes created for this course yet.</p>
          ) : (
            courseQuizzes.map((q) => (
              <div
                key={q._id}
                className="flex items-center justify-between rounded-md border p-3 text-sm"
              >
                <div className="flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-amber-500" />
                  <span className="font-medium">{q.title}</span>
                  <Badge variant="outline" className="capitalize text-[10px]">
                    {q.scope ?? (q.lesson_id ? 'lesson' : q.section_id ? 'section' : 'course')}
                  </Badge>
                </div>
                <PermissionGate permission={PERMISSIONS.QUIZZES_MANAGE_OWN}>
                  <Button variant="ghost" size="sm" asChild>
                    <Link to={`/quizzes/${q._id}/edit`}>Edit</Link>
                  </Button>
                </PermissionGate>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(deletingSection)}
        onOpenChange={(open) => !open && setDeletingSection(null)}
        title="Delete Section"
        description={`Delete section "${deletingSection?.title}" and all its lessons?`}
        confirmLabel="Delete Section"
        isLoading={isDeletingSection}
        onConfirm={async () => {
          if (!deletingSection) return;
          try {
            await deleteSection(deletingSection._id).unwrap();
            toast.success('Section deleted');
            setDeletingSection(null);
          } catch (err) {
            toast.error(
              (err as { data?: { message?: string } })?.data?.message ||
                'Failed to delete section',
            );
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingLesson)}
        onOpenChange={(open) => !open && setDeletingLesson(null)}
        title="Delete Lesson"
        description={`Delete lesson "${deletingLesson?.lesson.title}"?`}
        confirmLabel="Delete Lesson"
        isLoading={isDeletingLesson}
        onConfirm={async () => {
          if (!deletingLesson) return;
          try {
            await deleteLesson({
              sectionId: deletingLesson.sectionId,
              lessonId: deletingLesson.lesson._id,
            }).unwrap();
            toast.success('Lesson deleted');
            setDeletingLesson(null);
          } catch (err) {
            toast.error(
              (err as { data?: { message?: string } })?.data?.message ||
                'Failed to delete lesson',
            );
          }
        }}
      />
    </div>
  );
}
