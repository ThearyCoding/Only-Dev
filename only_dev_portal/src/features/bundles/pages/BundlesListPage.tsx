import type { ColumnDef } from '@tanstack/react-table';
import { Globe, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/components/shared/DataTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  useDeleteBundleMutation,
  useGetManageBundlesQuery,
  useToggleBundlePublishMutation,
} from '@/features/bundles/api/bundlesApi';
import type { BundleRecord } from '@/features/bundles/types';

export function BundlesListPage() {
  const navigate = useNavigate();
  const [deleteTarget, setDeleteTarget] = useState<BundleRecord | null>(null);
  const { data, isLoading } = useGetManageBundlesQuery({ page: 1, limit: 50 });
  const [togglePublish] = useToggleBundlePublishMutation();
  const [deleteBundle, { isLoading: isDeleting }] = useDeleteBundleMutation();

  const handleToggle = async (bundle: BundleRecord) => {
    try {
      await togglePublish(bundle._id).unwrap();
      toast.success(bundle.is_published ? 'Bundle unpublished' : 'Bundle published');
    } catch {
      toast.error('Failed to update bundle');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteBundle(deleteTarget._id).unwrap();
      toast.success(`Deleted bundle "${deleteTarget.title}"`);
      setDeleteTarget(null);
    } catch {
      toast.error('Failed to delete bundle');
    }
  };

  const columns: ColumnDef<BundleRecord>[] = [
    {
      accessorKey: 'title',
      header: 'Bundle',
      cell: ({ row }) => (
        <div className="max-w-md space-y-1">
          <div className="font-medium">{row.original.title}</div>
          <div className="line-clamp-1 text-xs text-muted-foreground">
            {row.original.description}
          </div>
        </div>
      ),
    },
    {
      id: 'courses',
      header: 'Courses',
      cell: ({ row }) => (
        <Badge variant="secondary">{row.original.course_ids?.length ?? 0} courses</Badge>
      ),
    },
    {
      accessorKey: 'price',
      header: 'Price',
      cell: ({ row }) => (
        <div className="text-sm font-medium">
          ${Number(row.original.price ?? 0).toFixed(2)}
          {row.original.discount_percent > 0 && (
            <span className="ml-2 text-xs text-emerald-600">
              ({row.original.discount_percent}% off)
            </span>
          )}
        </div>
      ),
    },
    {
      accessorKey: 'enrolled_count',
      header: 'Enrollments',
      cell: ({ row }) => {
        const count = Number(row.original.enrolled_count ?? 0);
        const revenue = count * Number(row.original.price ?? 0);
        return (
          <div className="text-sm">
            <span className="font-medium">{count}</span>
            {revenue > 0 && (
              <span className="ml-1.5 text-xs text-muted-foreground">
                (${revenue.toFixed(0)})
              </span>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: 'is_published',
      header: 'Status',
      cell: ({ row }) => (
        <Badge variant={row.original.is_published ? 'default' : 'outline'}>
          {row.original.is_published ? 'Published' : 'Draft'}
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
            onClick={() => navigate(`/bundles/${row.original._id}/edit`)}
            title="Edit bundle"
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleToggle(row.original)}
            title={row.original.is_published ? 'Unpublish' : 'Publish'}
          >
            <Globe className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDeleteTarget(row.original)}
            title="Delete bundle"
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
        title="Course Bundles & Learning Paths"
        description="Group courses into curated tracks with bundle pricing."
        action={
          <Button onClick={() => navigate('/bundles/new')}>
            <Plus className="mr-2 h-4 w-4" />
            Create Bundle
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={data?.bundles ?? []}
        isLoading={isLoading}
        searchPlaceholder="Search bundles..."
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Course Bundle"
        description={`Delete "${deleteTarget?.title ?? ''}"?`}
        confirmLabel="Delete"
        variant="destructive"
        isLoading={isDeleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
