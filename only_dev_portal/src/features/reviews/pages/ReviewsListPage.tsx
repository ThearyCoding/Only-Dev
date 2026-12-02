import type { ColumnDef } from '@tanstack/react-table';
import { Eye, EyeOff, MoreHorizontal, Star, Trash2 } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/components/shared/DataTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { PermissionGate } from '@/components/shared/PermissionGate';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  useDeleteReviewMutation,
  useGetManageReviewsQuery,
  useModerateReviewMutation,
} from '@/features/reviews/api/reviewsApi';
import type { ReviewRecord } from '@/features/reviews/types';
import { PERMISSIONS } from '@/lib/permissions';

export function ReviewsListPage() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [deletingReview, setDeletingReview] = useState<ReviewRecord | null>(null);

  const { data, isLoading } = useGetManageReviewsQuery({
    page,
    limit: 10,
    status: statusFilter === 'ALL' ? undefined : statusFilter,
  });

  const [moderateReview] = useModerateReviewMutation();
  const [deleteReview, { isLoading: isDeleting }] = useDeleteReviewMutation();

  const handleModerate = useCallback(
    async (review: ReviewRecord, nextStatus: 'published' | 'hidden') => {
      try {
        await moderateReview({ id: review._id, status: nextStatus }).unwrap();
        toast.success(`Review ${nextStatus === 'hidden' ? 'hidden' : 'published'}`);
      } catch (err) {
        const message =
          (err as { data?: { message?: string } })?.data?.message ||
          'Failed to moderate review';
        toast.error(message);
      }
    },
    [moderateReview],
  );

  const handleConfirmDelete = async () => {
    if (!deletingReview) return;
    try {
      await deleteReview(deletingReview._id).unwrap();
      toast.success('Review deleted');
      setDeletingReview(null);
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to delete review';
      toast.error(message);
    }
  };

  const columns = useMemo<ColumnDef<ReviewRecord>[]>(
    () => [
      {
        id: 'student',
        header: 'Student',
        cell: ({ row }) => {
          const u = row.original.user_id;
          return (
            <div>
              <div className="font-medium">{u?.full_name ?? 'Unknown'}</div>
              <div className="text-xs text-muted-foreground">{u?.email ?? '—'}</div>
            </div>
          );
        },
      },
      {
        id: 'course',
        header: 'Course',
        cell: ({ row }) => (
          <span className="font-medium line-clamp-1">
            {row.original.course_id?.title ?? 'Deleted course'}
          </span>
        ),
      },
      {
        accessorKey: 'rating',
        header: 'Rating',
        cell: ({ row }) => (
          <span className="inline-flex items-center gap-1 font-medium">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {row.original.rating}/5
          </span>
        ),
      },
      {
        accessorKey: 'comment',
        header: 'Comment',
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground line-clamp-2 max-w-xs">
            {row.original.comment || '—'}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => {
          const review = row.original;
          return (
            <PermissionGate
              permission={[PERMISSIONS.COURSES_PUBLISH, PERMISSIONS.COURSES_DELETE_ANY]}
            >
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Review actions">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <PermissionGate permission={PERMISSIONS.COURSES_PUBLISH}>
                    {review.status === 'published' ? (
                      <DropdownMenuItem onClick={() => handleModerate(review, 'hidden')}>
                        <EyeOff className="h-4 w-4" />
                        Hide review
                      </DropdownMenuItem>
                    ) : (
                      <DropdownMenuItem onClick={() => handleModerate(review, 'published')}>
                        <Eye className="h-4 w-4" />
                        Publish review
                      </DropdownMenuItem>
                    )}
                  </PermissionGate>
                  <PermissionGate permission={PERMISSIONS.COURSES_DELETE_ANY}>
                    <DropdownMenuItem
                      onClick={() => setDeletingReview(review)}
                      className="text-destructive focus:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete review
                    </DropdownMenuItem>
                  </PermissionGate>
                </DropdownMenuContent>
              </DropdownMenu>
            </PermissionGate>
          );
        },
      },
    ],
    [handleModerate],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Course Reviews"
        description="Monitor student ratings and moderate course reviews."
      />

      <DataTable
        columns={columns}
        data={data?.reviews ?? []}
        isLoading={isLoading}
        toolbar={
          <Select
            value={statusFilter}
            onValueChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[160px] bg-card">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="published">Published</SelectItem>
              <SelectItem value="hidden">Hidden</SelectItem>
            </SelectContent>
          </Select>
        }
        serverPagination={{
          page: data?.page ?? page,
          totalPages: data?.total_pages ?? 1,
          total: data?.total ?? 0,
          onPageChange: setPage,
        }}
        emptyMessage="No student reviews found."
      />

      <ConfirmDialog
        open={Boolean(deletingReview)}
        onOpenChange={(open) => !open && setDeletingReview(null)}
        title="Delete Review"
        description="Are you sure you want to permanently delete this student review?"
        confirmLabel="Delete Review"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
