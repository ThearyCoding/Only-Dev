import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { FormDialog } from '@/components/shared/FormDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  useAddSectionMutation,
  useUpdateSectionMutation,
} from '@/features/courses/api/coursesApi';
import type { CourseSection } from '@/features/courses/types';

const sectionSchema = z.object({
  title: z.string().min(2, 'Section title is required'),
  learningObjective: z.string().optional(),
});

type SectionFormValues = z.infer<typeof sectionSchema>;

interface SectionFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courseId: string;
  section: CourseSection | null;
}

export function SectionFormDialog({
  open,
  onOpenChange,
  courseId,
  section,
}: SectionFormDialogProps) {
  const isEditing = Boolean(section);
  const [addSection, { isLoading: isAdding }] = useAddSectionMutation();
  const [updateSection, { isLoading: isUpdating }] = useUpdateSectionMutation();
  const isSubmitting = isAdding || isUpdating;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SectionFormValues>({
    resolver: zodResolver(sectionSchema),
    defaultValues: { title: '', learningObjective: '' },
  });

  useEffect(() => {
    if (open) {
      reset({
        title: section?.title ?? '',
        learningObjective: section?.learning_objective ?? '',
      });
    }
  }, [open, section, reset]);

  const onSubmit = async (values: SectionFormValues) => {
    try {
      if (section) {
        await updateSection({ sectionId: section._id, ...values }).unwrap();
        toast.success('Section updated');
      } else {
        await addSection({ courseId, ...values }).unwrap();
        toast.success('Section added');
      }
      onOpenChange(false);
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to save section';
      toast.error(message);
    }
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? 'Edit Section' : 'Add Section'}
      description="Organize your course curriculum into logical chapters."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="section-title">Section Title</Label>
          <Input
            id="section-title"
            placeholder="Getting Started"
            {...register('title')}
          />
          {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="section-obj">Learning Objective</Label>
          <Textarea
            id="section-obj"
            rows={2}
            placeholder="By the end of this section, students will..."
            {...register('learningObjective')}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEditing ? 'Save Section' : 'Add Section'}
          </Button>
        </div>
      </form>
    </FormDialog>
  );
}
