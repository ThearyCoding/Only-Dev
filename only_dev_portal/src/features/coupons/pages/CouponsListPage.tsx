import type { ColumnDef } from '@tanstack/react-table';
import { Plus, Power, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/components/shared/DataTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  useDeleteCouponMutation,
  useGetManageCouponsQuery,
  useToggleCouponMutation,
} from '@/features/coupons/api/couponsApi';
import type { CouponRecord } from '@/features/coupons/types';

export function CouponsListPage() {
  const navigate = useNavigate();
  const [deleteTarget, setDeleteTarget] = useState<CouponRecord | null>(null);
  const { data, isLoading } = useGetManageCouponsQuery({ page: 1, limit: 50 });
  const [toggleCoupon] = useToggleCouponMutation();
  const [deleteCoupon, { isLoading: isDeleting }] = useDeleteCouponMutation();

  const handleToggle = async (coupon: CouponRecord) => {
    try {
      await toggleCoupon(coupon._id).unwrap();
      toast.success(coupon.is_active ? 'Coupon deactivated' : 'Coupon activated');
    } catch {
      toast.error('Failed to update coupon');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteCoupon(deleteTarget._id).unwrap();
      toast.success(`Deleted coupon ${deleteTarget.code}`);
      setDeleteTarget(null);
    } catch {
      toast.error('Failed to delete coupon');
    }
  };

  const columns: ColumnDef<CouponRecord>[] = [
    {
      accessorKey: 'code',
      header: 'Promo Code',
      cell: ({ row }) => (
        <span className="font-mono font-semibold">{row.original.code}</span>
      ),
    },
    {
      accessorKey: 'discount_percent',
      header: 'Discount',
      cell: ({ row }) => <Badge variant="secondary">{row.original.discount_percent}% OFF</Badge>,
    },
    {
      id: 'scope',
      header: 'Course Scope',
      cell: ({ row }) => (
        <span className="text-sm">{row.original.course_id?.title ?? 'All Courses'}</span>
      ),
    },
    {
      id: 'usage',
      header: 'Usage',
      cell: ({ row }) => (
        <span className="text-sm">
          {row.original.used_count} / {row.original.max_uses ?? '∞'}
        </span>
      ),
    },
    {
      accessorKey: 'is_active',
      header: 'Status',
      cell: ({ row }) => (
        <Badge variant={row.original.is_active ? 'default' : 'outline'}>
          {row.original.is_active ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleToggle(row.original)}
            title={row.original.is_active ? 'Deactivate' : 'Activate'}
          >
            <Power className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDeleteTarget(row.original)}
            title="Delete"
          >
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Promo Codes & Coupons"
        description="Manage discount codes for course enrollments."
        action={
          <Button onClick={() => navigate('/coupons/new')}>
            <Plus className="mr-2 h-4 w-4" />
            Create Coupon
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={data?.coupons ?? []}
        isLoading={isLoading}
        searchPlaceholder="Search promo codes..."
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Promo Code"
        description={`Delete promo code "${deleteTarget?.code ?? ''}"?`}
        confirmLabel="Delete"
        variant="destructive"
        isLoading={isDeleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
