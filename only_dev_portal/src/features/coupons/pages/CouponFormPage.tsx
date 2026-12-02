import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { FormPageLayout } from '@/components/shared/FormPageLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useCreateCouponMutation } from '@/features/coupons/api/couponsApi';
import { useGetManageCoursesQuery } from '@/features/courses/api/coursesApi';

export function CouponFormPage() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [discountPercent, setDiscountPercent] = useState('20');
  const [courseId, setCourseId] = useState('all');
  const [maxUses, setMaxUses] = useState('');
  const [expiresAt, setExpiresAt] = useState('');

  const { data: coursesData } = useGetManageCoursesQuery({ page: 1, limit: 100 });
  const [createCoupon, { isLoading }] = useCreateCouponMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const pct = Number(discountPercent);
    if (!code.trim() || Number.isNaN(pct) || pct < 1 || pct > 100) {
      toast.error('Enter a valid promo code and discount (1–100%)');
      return;
    }

    try {
      await createCoupon({
        code: code.trim().toUpperCase(),
        discountPercent: pct,
        ...(courseId !== 'all' ? { courseId } : {}),
        ...(maxUses.trim() ? { maxUses: Number(maxUses) } : {}),
        ...(expiresAt ? { expiresAt: new Date(expiresAt).toISOString() } : {}),
      }).unwrap();
      toast.success(`Created promo code ${code.trim().toUpperCase()}`);
      navigate('/coupons');
    } catch {
      toast.error('Failed to create promo code');
    }
  };

  return (
    <FormPageLayout
      title="Create Promo Code"
      description="Configure a new discount code for students."
      backTo="/coupons"
      backLabel="Back to Coupons"
    >
      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Coupon Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="code">Promo Code</Label>
                <Input
                  id="code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="LAUNCH25"
                  className="font-mono uppercase"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="discount">Discount (%)</Label>
                <Input
                  id="discount"
                  type="number"
                  min={1}
                  max={100}
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Course Scope</Label>
                <Select value={courseId} onValueChange={setCourseId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select course scope" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Courses</SelectItem>
                    {(coursesData?.courses ?? []).map((course) => (
                      <SelectItem key={course._id} value={course._id}>
                        {course.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="maxUses">Max Uses (optional)</Label>
                <Input
                  id="maxUses"
                  type="number"
                  min={1}
                  value={maxUses}
                  onChange={(e) => setMaxUses(e.target.value)}
                  placeholder="Unlimited"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="expiresAt">Expiration Date (optional)</Label>
              <Input
                id="expiresAt"
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => navigate('/coupons')}>
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? 'Creating...' : 'Create Coupon'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </FormPageLayout>
  );
}
