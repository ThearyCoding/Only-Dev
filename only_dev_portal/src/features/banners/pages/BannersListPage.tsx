import type { ColumnDef } from '@tanstack/react-table';
import { MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/components/shared/DataTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { PermissionGate } from '@/components/shared/PermissionGate';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  useDeleteBannerMutation,
  useGetManageBannersQuery,
} from '@/features/banners/api/bannersApi';
import type { Banner } from '@/features/banners/types';
import { PERMISSIONS } from '@/lib/permissions';

export function BannersListPage() {
  const { data: banners = [], isLoading } = useGetManageBannersQuery();
  const [deleteBanner, { isLoading: isDeleting }] = useDeleteBannerMutation();
  const [deletingBanner, setDeletingBanner] = useState<Banner | null>(null);

  const handleConfirmDelete = async () => {
    if (!deletingBanner) return;
    try {
      await deleteBanner(deletingBanner._id).unwrap();
      toast.success('Banner deleted');
      setDeletingBanner(null);
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to delete banner';
      toast.error(message);
    }
  };

  const columns = useMemo<ColumnDef<Banner>[]>(
    () => [
      {
        accessorKey: 'image_url',
        header: 'Banner',
        cell: ({ row }) => {
          const banner = row.original;
          return (
            <div className="flex items-center gap-3">
              <img
                src={banner.image_url}
                alt={banner.title || 'Home banner'}
                className="h-12 w-24 rounded object-cover border bg-muted shrink-0"
              />
              <div className="min-w-0">
                <div className="font-medium truncate max-w-[220px]">
                  {banner.title || 'Untitled Banner'}
                </div>
                <div className="text-xs text-muted-foreground truncate max-w-[220px]">
                  {banner.target_url || banner.target_id || 'No target'}
                </div>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: 'action_type',
        header: 'Click Action',
        cell: ({ row }) => (
          <Badge variant="outline" className="capitalize">
            {row.original.action_type || 'none'}
          </Badge>
        ),
      },
      {
        accessorKey: 'order',
        header: 'Order',
        cell: ({ row }) => <span className="text-sm">{row.original.order}</span>,
      },
      {
        accessorKey: 'is_active',
        header: 'Status',
        cell: ({ row }) => (
          <StatusBadge status={row.original.is_active ? 'active' : 'draft'} />
        ),
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => {
          const banner = row.original;
          return (
            <PermissionGate permission={PERMISSIONS.COURSES_PUBLISH}>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Banner actions">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem asChild>
                    <Link to={`/banners/${banner._id}/edit`}>
                      <Pencil className="h-4 w-4" />
                      Edit banner
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setDeletingBanner(banner)}
                    className="text-destructive focus:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete banner
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </PermissionGate>
          );
        },
      },
    ],
    [],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Home Banners"
        description="Manage promotional banners and configure tap actions for the mobile app."
        actionPermission={PERMISSIONS.COURSES_PUBLISH}
        action={
          <Button asChild>
            <Link to="/banners/new">
              <Plus className="h-4 w-4" />
              Create Banner
            </Link>
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={banners}
        isLoading={isLoading}
        searchPlaceholder="Filter banners..."
        emptyMessage="No banners found."
      />

      <ConfirmDialog
        open={Boolean(deletingBanner)}
        onOpenChange={(open) => !open && setDeletingBanner(null)}
        title="Delete Banner"
        description="Are you sure you want to delete this home banner?"
        confirmLabel="Delete Banner"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
