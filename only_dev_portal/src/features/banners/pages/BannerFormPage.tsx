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
  useCreateBannerMutation,
  useGetManageBannersQuery,
  useUpdateBannerMutation,
} from '@/features/banners/api/bannersApi';
import type { BannerActionType } from '@/features/banners/types';
import { useGetManageCategoriesQuery } from '@/features/categories/api/categoriesApi';
import { useGetManageCoursesQuery } from '@/features/courses/api/coursesApi';

const MOBILE_APP_ROUTES = [
  { label: 'Home (/home)', value: '/home' },
  { label: 'Search (/search)', value: '/search' },
  { label: 'Settings (/setting)', value: '/setting' },
  { label: 'Login (/login)', value: '/login' },
];

const bannerSchema = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
  imageUrl: z.string().url('Enter a valid banner image URL or upload an image'),
  actionType: z.enum(['none', 'course', 'category', 'webview', 'route', 'detail']),
  targetId: z.string().optional(),
  targetUrl: z.string().optional(),
  order: z.coerce.number().min(0),
  isActive: z.boolean(),
});

type BannerFormValues = z.infer<typeof bannerSchema>;

export function BannerFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const { data: banners = [], isLoading: isFetching } = useGetManageBannersQuery(undefined, {
    skip: !isEditing,
  });
  const banner = isEditing ? banners.find((b) => b._id === id) : undefined;

  const { data: coursesData } = useGetManageCoursesQuery({ limit: 100 });
  const courses = coursesData?.courses ?? [];
  const { data: categories = [] } = useGetManageCategoriesQuery();

  const [createBanner, { isLoading: isCreating }] = useCreateBannerMutation();
  const [updateBanner, { isLoading: isUpdating }] = useUpdateBannerMutation();
  const isSubmitting = isCreating || isUpdating;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<BannerFormValues>({
    resolver: zodResolver(bannerSchema) as never,
    defaultValues: {
      title: '',
      description: '',
      imageUrl: '',
      actionType: 'none',
      targetId: '',
      targetUrl: '',
      order: 0,
      isActive: true,
    },
  });

  useEffect(() => {
    if (banner) {
      reset({
        title: banner.title ?? '',
        description: banner.description ?? '',
        imageUrl: banner.image_url,
        actionType: banner.action_type ?? 'none',
        targetId: banner.target_id ?? '',
        targetUrl: banner.target_url ?? '',
        order: banner.order,
        isActive: banner.is_active,
      });
    }
  }, [banner, reset]);

  const imageUrl = watch('imageUrl');
  const actionType = watch('actionType');
  const targetId = watch('targetId');
  const targetUrl = watch('targetUrl');
  const isActive = watch('isActive');

  const onSubmit = async (values: BannerFormValues) => {
    const payload = {
      title: values.title ?? '',
      description: values.description ?? '',
      imageUrl: values.imageUrl,
      actionType: values.actionType,
      targetId:
        values.actionType === 'course' || values.actionType === 'category'
          ? (values.targetId ?? '')
          : '',
      targetUrl:
        values.actionType === 'webview' ||
        values.actionType === 'route' ||
        values.actionType === 'detail'
          ? (values.targetUrl ?? '')
          : '',
      order: values.order,
      isActive: values.isActive,
    };

    try {
      if (id) {
        await updateBanner({ id, ...payload }).unwrap();
        toast.success('Banner updated');
      } else {
        await createBanner(payload).unwrap();
        toast.success('Banner created');
      }
      navigate('/banners');
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to save banner';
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
      backTo="/banners"
      backLabel="Back to Banners"
      title={isEditing ? 'Edit Home Banner' : 'Create Home Banner'}
      description="Upload a promotional banner image and configure what happens when a student taps it."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="banner-title">Banner Title (optional)</Label>
          <Input
            id="banner-title"
            placeholder="Summer Flutter Bootcamp — 50% Off"
            {...register('title')}
          />
        </div>

        <div className="space-y-2">
          <Label>Banner Image</Label>
          <R2FileUploader
            folder="images"
            accept="image/*"
            label="Upload Banner Image"
            value={imageUrl}
            onUploaded={({ publicUrl }) =>
              setValue('imageUrl', publicUrl, { shouldValidate: true, shouldDirty: true })
            }
            onClear={() => setValue('imageUrl', '', { shouldValidate: true })}
          />
          <Input placeholder="Or paste banner URL (https://...)" {...register('imageUrl')} />
          {errors.imageUrl && (
            <p className="text-xs text-destructive">{errors.imageUrl.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label>Click Action</Label>
          <Select
            value={actionType}
            onValueChange={(val) => {
              setValue('actionType', val as BannerActionType, { shouldDirty: true });
              setValue('targetId', '');
              setValue('targetUrl', '');
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None (Display only)</SelectItem>
              <SelectItem value="course">Open Course Detail</SelectItem>
              <SelectItem value="category">Open Category Courses</SelectItem>
              <SelectItem value="webview">Open In-App WebView / URL</SelectItem>
              <SelectItem value="route">Navigate to Mobile App Route</SelectItem>
              <SelectItem value="detail">Open Native Banner Detail Page</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {actionType === 'course' && (
          <div className="space-y-2 rounded-md border p-3 bg-muted/20">
            <Label>Target Course</Label>
            <Select
              value={targetId || ''}
              onValueChange={(val) => setValue('targetId', val, { shouldDirty: true })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a course" />
              </SelectTrigger>
              <SelectContent>
                {courses.map((c) => (
                  <SelectItem key={c._id} value={c._id}>
                    {c.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {actionType === 'category' && (
          <div className="space-y-2 rounded-md border p-3 bg-muted/20">
            <Label>Target Category</Label>
            <Select
              value={targetId || ''}
              onValueChange={(val) => setValue('targetId', val, { shouldDirty: true })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat._id} value={cat._id}>
                    {cat.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {actionType === 'webview' && (
          <div className="space-y-2 rounded-md border p-3 bg-muted/20">
            <Label htmlFor="banner-webview-url">WebView URL</Label>
            <Input
              id="banner-webview-url"
              placeholder="https://onlydev.com/promo"
              {...register('targetUrl')}
            />
          </div>
        )}

        {actionType === 'route' && (
          <div className="space-y-2 rounded-md border p-3 bg-muted/20">
            <Label>Mobile App Route</Label>
            <Select
              value={MOBILE_APP_ROUTES.some((r) => r.value === targetUrl) ? targetUrl : ''}
              onValueChange={(val) => setValue('targetUrl', val, { shouldDirty: true })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Pick a preset route or enter custom below" />
              </SelectTrigger>
              <SelectContent>
                {MOBILE_APP_ROUTES.map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input placeholder="Or custom GoRouter path (e.g. /search)" {...register('targetUrl')} />
          </div>
        )}

        {actionType === 'detail' && (
          <div className="space-y-3 rounded-md border p-3 bg-muted/20">
            <div className="space-y-2">
              <Label htmlFor="banner-desc">Promo Description</Label>
              <Textarea
                id="banner-desc"
                rows={4}
                placeholder="Full promotional details shown when user opens the banner..."
                {...register('description')}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="banner-cta-url">Optional CTA Link (https://...)</Label>
              <Input
                id="banner-cta-url"
                placeholder="https://onlydev.com/..."
                {...register('targetUrl')}
              />
            </div>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="banner-order">Display Order</Label>
            <Input id="banner-order" type="number" min={0} {...register('order')} />
          </div>

          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox
                checked={isActive}
                onCheckedChange={(checked) => setValue('isActive', Boolean(checked))}
              />
              <span>Active on home screen</span>
            </label>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={() => navigate('/banners')}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEditing ? 'Save Changes' : 'Create Banner'}
          </Button>
        </div>
      </form>
    </FormPageLayout>
  );
}
