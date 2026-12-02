import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { FormDialog } from '@/components/shared/FormDialog';
import { R2FileUploader } from '@/components/shared/R2FileUploader';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
} from '@/features/categories/api/categoriesApi';
import type { Category } from '@/features/categories/types';

const categorySchema = z.object({
  title: z.string().min(2, 'Category title is required'),
  slug: z.string().optional(),
  imageUrl: z.string().url('Enter a valid image URL or upload an image'),
  order: z.coerce.number().min(0),
  isActive: z.boolean(),
});

type CategoryFormValues = z.infer<typeof categorySchema>;

interface CategoryFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: Category | null;
}

export function CategoryFormDialog({
  open,
  onOpenChange,
  category,
}: CategoryFormDialogProps) {
  const isEditing = Boolean(category);
  const [createCategory, { isLoading: isCreating }] = useCreateCategoryMutation();
  const [updateCategory, { isLoading: isUpdating }] = useUpdateCategoryMutation();
  const isSubmitting = isCreating || isUpdating;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema) as never,
    defaultValues: {
      title: '',
      slug: '',
      imageUrl: '',
      order: 0,
      isActive: true,
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        title: category?.title ?? '',
        slug: category?.slug ?? '',
        imageUrl: category?.image_url ?? '',
        order: category?.order ?? 0,
        isActive: category?.is_active ?? true,
      });
    }
  }, [open, category, reset]);

  const imageUrl = watch('imageUrl');
  const isActive = watch('isActive');

  const onSubmit = async (values: CategoryFormValues) => {
    try {
      if (category) {
        await updateCategory({
          id: category._id,
          title: values.title,
          slug: values.slug || undefined,
          imageUrl: values.imageUrl,
          order: values.order,
          isActive: values.isActive,
        }).unwrap();
        toast.success(`Updated category "${values.title}"`);
      } else {
        await createCategory({
          title: values.title,
          slug: values.slug || undefined,
          imageUrl: values.imageUrl,
          order: values.order,
          isActive: values.isActive,
        }).unwrap();
        toast.success(`Created category "${values.title}"`);
      }
      onOpenChange(false);
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to save category';
      toast.error(message);
    }
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? `Edit Category: ${category?.title}` : 'Create Category'}
      description="Organize courses into browsable platform categories."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="cat-title">Title</Label>
            <Input id="cat-title" placeholder="Mobile Development" {...register('title')} />
            {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="cat-slug">Slug (optional)</Label>
            <Input id="cat-slug" placeholder="mobile-development" {...register('slug')} />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="cat-order">Display Order</Label>
            <Input id="cat-order" type="number" min={0} {...register('order')} />
          </div>

          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox
                checked={isActive}
                onCheckedChange={(checked) => setValue('isActive', Boolean(checked))}
              />
              <span>Active in catalog</span>
            </label>
          </div>
        </div>

        <div className="space-y-2">
          <Label>Category Image</Label>
          <R2FileUploader
            folder="images"
            accept="image/*"
            label="Upload Category Image"
            value={imageUrl}
            onUploaded={({ publicUrl }) =>
              setValue('imageUrl', publicUrl, { shouldValidate: true, shouldDirty: true })
            }
            onClear={() => setValue('imageUrl', '', { shouldValidate: true })}
          />
          <Input placeholder="Or paste image URL (https://...)" {...register('imageUrl')} />
          {errors.imageUrl && (
            <p className="text-xs text-destructive">{errors.imageUrl.message}</p>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEditing ? 'Save Changes' : 'Create Category'}
          </Button>
        </div>
      </form>
    </FormDialog>
  );
}
