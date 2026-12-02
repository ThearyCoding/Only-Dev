import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { FormDialog } from '@/components/shared/FormDialog';
import { R2FileUploader } from '@/components/shared/R2FileUploader';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  useAddLessonMutation,
  useUpdateLessonMutation,
} from '@/features/courses/api/coursesApi';
import type { CourseLesson, LessonType } from '@/features/courses/types';
import { useGetQuizzesByCourseQuery } from '@/features/quizzes/api/quizzesApi';

const lessonSchema = z.object({
  title: z.string().min(2, 'Lesson title is required'),
  type: z.enum(['video', 'article', 'quiz', 'resource']),
  isFreePreview: z.boolean(),
  rawVideoUrl: z.string().optional(),
  durationSeconds: z.coerce.number().min(0).optional(),
  articleMarkdown: z.string().optional(),
  quizId: z.string().optional(),
});

type LessonFormValues = z.infer<typeof lessonSchema>;

interface LessonFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courseId: string;
  sectionId: string;
  lesson: CourseLesson | null;
}

export function LessonFormDialog({
  open,
  onOpenChange,
  courseId,
  sectionId,
  lesson,
}: LessonFormDialogProps) {
  const isEditing = Boolean(lesson);
  const { data: courseQuizzes = [] } = useGetQuizzesByCourseQuery(courseId, {
    skip: !open || !courseId,
  });
  const [addLesson, { isLoading: isAdding }] = useAddLessonMutation();
  const [updateLesson, { isLoading: isUpdating }] = useUpdateLessonMutation();
  const isSubmitting = isAdding || isUpdating;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<LessonFormValues>({
    resolver: zodResolver(lessonSchema) as never,
    defaultValues: {
      title: '',
      type: 'video',
      isFreePreview: false,
      rawVideoUrl: '',
      durationSeconds: 0,
      articleMarkdown: '',
      quizId: '',
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        title: lesson?.title ?? '',
        type: lesson?.type ?? 'video',
        isFreePreview: lesson?.is_free_preview ?? false,
        rawVideoUrl: lesson?.video?.raw_url ?? lesson?.video?.hls_url ?? '',
        durationSeconds: lesson?.video?.duration_seconds ?? 0,
        articleMarkdown: lesson?.article?.content_markdown ?? '',
        quizId: lesson?.quiz_id ?? '',
      });
    }
  }, [open, lesson, reset]);

  const lessonType = watch('type');
  const isFreePreview = watch('isFreePreview');
  const rawVideoUrl = watch('rawVideoUrl');
  const quizId = watch('quizId');

  const onSubmit = async (values: LessonFormValues) => {
    const payload = {
      sectionId,
      title: values.title,
      type: values.type,
      isFreePreview: values.isFreePreview,
      ...(values.type === 'video' && values.rawVideoUrl
        ? {
            video: {
              source: 'r2',
              rawUrl: values.rawVideoUrl,
              durationSeconds: values.durationSeconds || 0,
            },
          }
        : {}),
      ...(values.type === 'article' && values.articleMarkdown
        ? {
            article: {
              contentMarkdown: values.articleMarkdown,
              readTimeMinutes: Math.max(1, Math.ceil(values.articleMarkdown.length / 800)),
            },
          }
        : {}),
      ...(values.type === 'quiz' && values.quizId ? { quizId: values.quizId } : {}),
    };

    try {
      if (lesson) {
        await updateLesson({ ...payload, lessonId: lesson._id }).unwrap();
        toast.success('Lesson updated');
      } else {
        await addLesson(payload).unwrap();
        toast.success('Lesson added');
      }
      onOpenChange(false);
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to save lesson';
      toast.error(message);
    }
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? `Edit Lesson: ${lesson?.title}` : 'Add Lesson'}
      description="Upload lesson video to Cloudflare R2 or author article content."
      className="sm:max-w-xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="lesson-title">Lesson Title</Label>
          <Input id="lesson-title" placeholder="1. Introduction to Architecture" {...register('title')} />
          {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Lesson Type</Label>
            <Select
              value={lessonType}
              onValueChange={(val) => setValue('type', val as LessonType, { shouldDirty: true })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="video">Video</SelectItem>
                <SelectItem value="article">Article</SelectItem>
                <SelectItem value="quiz">Quiz</SelectItem>
                <SelectItem value="resource">Resource</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox
                checked={isFreePreview}
                onCheckedChange={(checked) => setValue('isFreePreview', Boolean(checked))}
              />
              <span>Free Preview Lesson</span>
            </label>
          </div>
        </div>

        {lessonType === 'video' && (
          <div className="space-y-3 rounded-md border p-3 bg-muted/20">
            <Label>Lesson Video (MP4 / MOV)</Label>
            <R2FileUploader
              folder="videos"
              accept="video/*"
              label="Upload Video to R2"
              value={rawVideoUrl}
              onUploaded={({ publicUrl }) =>
                setValue('rawVideoUrl', publicUrl, { shouldDirty: true })
              }
              onClear={() => setValue('rawVideoUrl', '')}
            />
            <Input
              placeholder="Or paste direct video URL (https://...)"
              {...register('rawVideoUrl')}
            />
            <div className="space-y-1">
              <Label htmlFor="lesson-duration" className="text-xs">
                Duration (seconds)
              </Label>
              <Input id="lesson-duration" type="number" min={0} {...register('durationSeconds')} />
            </div>
          </div>
        )}

        {lessonType === 'article' && (
          <div className="space-y-2">
            <Label htmlFor="lesson-article">Article Content (Markdown / HTML)</Label>
            <Textarea
              id="lesson-article"
              rows={6}
              placeholder="Write lesson content..."
              {...register('articleMarkdown')}
            />
          </div>
        )}

        {lessonType === 'quiz' && (
          <div className="space-y-2 rounded-md border p-3 bg-muted/20">
            <div className="flex items-center justify-between">
              <Label>Link Course Quiz</Label>
              <Link
                to={`/quizzes/new?courseId=${courseId}&sectionId=${sectionId}`}
                className="text-xs font-medium text-primary hover:underline"
              >
                + Create new quiz
              </Link>
            </div>
            <Select
              value={quizId}
              onValueChange={(val) => setValue('quizId', val, { shouldDirty: true })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a quiz from this course" />
              </SelectTrigger>
              <SelectContent>
                {courseQuizzes.map((q) => (
                  <SelectItem key={q._id} value={q._id}>
                    {q.title} ({q.questions?.length ?? 0} questions)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEditing ? 'Save Lesson' : 'Add Lesson'}
          </Button>
        </div>
      </form>
    </FormDialog>
  );
}
