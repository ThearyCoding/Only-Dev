import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { FormPageLayout } from '@/components/shared/FormPageLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  useCreateBundleMutation,
  useGetBundleByIdQuery,
  useUpdateBundleMutation,
} from '@/features/bundles/api/bundlesApi';
import { useGetManageCoursesQuery } from '@/features/courses/api/coursesApi';

export function BundleFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('79');
  const [discountPercent, setDiscountPercent] = useState('20');
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);

  const { data: existingBundle } = useGetBundleByIdQuery(id!, { skip: !id });
  const { data: coursesData } = useGetManageCoursesQuery({ page: 1, limit: 100 });
  const [createBundle, { isLoading: isCreating }] = useCreateBundleMutation();
  const [updateBundle, { isLoading: isUpdating }] = useUpdateBundleMutation();
  const isLoading = isCreating || isUpdating;

  useEffect(() => {
    if (!existingBundle) return;
    setTitle(existingBundle.title ?? '');
    setDescription(existingBundle.description ?? '');
    setPrice(String(existingBundle.price ?? 0));
    setDiscountPercent(String(existingBundle.discount_percent ?? 0));
    setSelectedCourseIds(
      (existingBundle.course_ids ?? []).map((course) => course._id),
    );
  }, [existingBundle]);

  const toggleCourse = (id: string) => {
    setSelectedCourseIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3 || description.trim().length < 3 || selectedCourseIds.length === 0) {
      toast.error('Enter title, description, and select at least 1 course');
      return;
    }

    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        courseIds: selectedCourseIds,
        price: Number(price) || 0,
        discountPercent: Number(discountPercent) || 0,
      };
      if (isEdit && id) {
        await updateBundle({ id, body: payload }).unwrap();
        toast.success(`Updated bundle "${title.trim()}"`);
      } else {
        await createBundle({ ...payload, isPublished: true }).unwrap();
        toast.success(`Created bundle "${title.trim()}"`);
      }
      navigate('/bundles');
    } catch {
      toast.error(isEdit ? 'Failed to update bundle' : 'Failed to create bundle');
    }
  };

  return (
    <FormPageLayout
      title={isEdit ? 'Edit Course Bundle' : 'Create Course Bundle'}
      description="Combine multiple courses into a curated learning path."
      backTo="/bundles"
      backLabel="Back to Bundles"
    >
      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Bundle Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Full-Stack Mobile Mastery"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Learn Flutter, Riverpod, and NestJS end-to-end."
                rows={3}
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="price">Bundle Price (USD)</Label>
                <Input
                  id="price"
                  type="number"
                  min={0}
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="discount">Savings (%)</Label>
                <Input
                  id="discount"
                  type="number"
                  min={0}
                  max={90}
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Included Courses ({selectedCourseIds.length} selected)</Label>
              <div className="max-h-56 space-y-2 overflow-y-auto rounded-md border p-3">
                {(coursesData?.courses ?? []).map((course) => (
                  <label
                    key={course._id}
                    className="flex cursor-pointer items-center space-x-2 text-sm"
                  >
                    <Checkbox
                      checked={selectedCourseIds.includes(course._id)}
                      onCheckedChange={() => toggleCourse(course._id)}
                    />
                    <span>{course.title}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => navigate('/bundles')}>
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading
                  ? isEdit
                    ? 'Saving...'
                    : 'Creating...'
                  : isEdit
                    ? 'Save Changes'
                    : 'Create Bundle'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </FormPageLayout>
  );
}
