import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { FormPageLayout } from '@/components/shared/FormPageLayout';
import { R2FileUploader } from '@/components/shared/R2FileUploader';
import { Button } from '@/components/ui/button';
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
import { useGetCategoriesQuery } from '@/features/categories/api/categoriesApi';
import {
  useCreateCourseMutation,
  useGetCourseDetailQuery,
  useUpdateCourseMutation,
} from '@/features/courses/api/coursesApi';
import type { CourseLevel } from '@/features/courses/types';

const courseSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  shortDescription: z.string().optional(),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  thumbnailUrl: z.string().url('Enter a valid thumbnail URL or upload an image'),
  level: z.enum(['beginner', 'intermediate', 'advanced', 'all_levels']),
  category: z.string().min(2, 'Category is required'),
  price: z.coerce.number().min(0, 'Price cannot be negative'),
  currency: z.enum(['USD', 'KHR']),
});

type CourseFormValues = z.infer<typeof courseSchema>;

export function CourseFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const { data: categories = [] } = useGetCategoriesQuery();
  const { data: course, isLoading: isFetching } = useGetCourseDetailQuery(id ?? '', {
    skip: !isEditing,
  });

  const [createCourse, { isLoading: isCreating }] = useCreateCourseMutation();
  const [updateCourse, { isLoading: isUpdating }] = useUpdateCourseMutation();
  const isSubmitting = isCreating || isUpdating;

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CourseFormValues>({
    resolver: zodResolver(courseSchema) as never,
    defaultValues: {
      title: '',
      shortDescription: '',
      description: '',
      thumbnailUrl: '',
      level: 'beginner',
      category: '',
      price: 0,
      currency: 'USD',
    },
  });

  useEffect(() => {
    if (course) {
      reset({
        title: course.title,
        shortDescription: course.short_description ?? '',
        description: course.description,
        thumbnailUrl: course.thumbnail_url,
        level: course.level,
        category: course.category,
        price: course.price,
        currency: course.currency ?? 'USD',
      });
    }
  }, [course, reset]);

  const thumbnailUrl = watch('thumbnailUrl');
  const level = watch('level');
  const category = watch('category');
  const currency = watch('currency');

  const onSubmit = async (values: CourseFormValues) => {
    try {
      if (id) {
        await updateCourse({ id, ...values }).unwrap();
        toast.success(`Updated "${values.title}"`);
        navigate(`/courses/${id}`);
      } else {
        const created = await createCourse(values).unwrap();
        toast.success(`Created draft course "${values.title}"`);
        navigate(`/courses/${created._id}`);
      }
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to save course';
      toast.error(message);
    }
  };

  if (isEditing && isFetching) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <FormPageLayout
      backTo={isEditing ? `/courses/${id}` : '/courses'}
      backLabel={isEditing ? 'Back to Course' : 'Back to Courses'}
      title={isEditing ? `Edit Course: ${course?.title ?? ''}` : 'Create New Course'}
      description="Configure course metadata, pricing, and thumbnail."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="course-title">Title</Label>
          <Input id="course-title" placeholder="Flutter & NestJS Fullstack" {...register('title')} />
          {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Category</Label>
            <Select
              value={category}
              onValueChange={(val) =>
                setValue('category', val, { shouldValidate: true, shouldDirty: true })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat._id} value={cat.title}>
                    {cat.title}
                  </SelectItem>
                ))}
                {category && !categories.some((c) => c.title === category) && (
                  <SelectItem value={category}>{category}</SelectItem>
                )}
              </SelectContent>
            </Select>
            {errors.category && (
              <p className="text-xs text-destructive">{errors.category.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Level</Label>
            <Select
              value={level}
              onValueChange={(val) => setValue('level', val as CourseLevel, { shouldDirty: true })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="beginner">Beginner</SelectItem>
                <SelectItem value="intermediate">Intermediate</SelectItem>
                <SelectItem value="advanced">Advanced</SelectItem>
                <SelectItem value="all_levels">All Levels</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="course-price">Price</Label>
            <Input id="course-price" type="number" step="0.01" min={0} {...register('price')} />
            {errors.price && <p className="text-xs text-destructive">{errors.price.message}</p>}
          </div>

          <div className="space-y-2">
            <Label>Currency</Label>
            <Select
              value={currency}
              onValueChange={(val) =>
                setValue('currency', val as 'USD' | 'KHR', { shouldDirty: true })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="USD">USD</SelectItem>
                <SelectItem value="KHR">KHR</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label>Thumbnail</Label>
          <R2FileUploader
            folder="thumbnails"
            accept="image/*"
            label="Upload Thumbnail"
            value={thumbnailUrl}
            onUploaded={({ publicUrl }) =>
              setValue('thumbnailUrl', publicUrl, { shouldValidate: true, shouldDirty: true })
            }
            onClear={() => setValue('thumbnailUrl', '', { shouldValidate: true })}
          />
          <Input placeholder="Or paste thumbnail URL (https://...)" {...register('thumbnailUrl')} />
          {errors.thumbnailUrl && (
            <p className="text-xs text-destructive">{errors.thumbnailUrl.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="course-short">Short Description</Label>
          <Input
            id="course-short"
            placeholder="One-line summary for course cards"
            {...register('shortDescription')}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="course-desc">Full Description</Label>
          <Textarea
            id="course-desc"
            rows={4}
            placeholder="What students will learn in this course..."
            {...register('description')}
          />
          {errors.description && (
            <p className="text-xs text-destructive">{errors.description.message}</p>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate(isEditing ? `/courses/${id}` : '/courses')}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEditing ? 'Save Changes' : 'Create Course'}
          </Button>
        </div>
      </form>
    </FormPageLayout>
  );
}
