import type { ColumnDef } from '@tanstack/react-table';
import { Pin, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/components/shared/DataTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  useDeleteAnnouncementMutation,
  useGetManageAnnouncementsQuery,
} from '@/features/announcements/api/announcementsApi';
import type { AnnouncementRecord } from '@/features/announcements/types';

export function AnnouncementsListPage() {
  const navigate = useNavigate();
  const [deleteTarget, setDeleteTarget] = useState<AnnouncementRecord | null>(null);
  const { data, isLoading } = useGetManageAnnouncementsQuery({ page: 1, limit: 50 });
  const [deleteAnnouncement, { isLoading: isDeleting }] = useDeleteAnnouncementMutation();

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteAnnouncement(deleteTarget._id).unwrap();
      toast.success('Announcement deleted');
      setDeleteTarget(null);
    } catch {
      toast.error('Failed to delete announcement');
    }
  };

  const columns: ColumnDef<AnnouncementRecord>[] = [
    {
      accessorKey: 'title',
      header: 'Announcement',
      cell: ({ row }) => (
        <div className="max-w-md space-y-1">
          <div className="flex items-center gap-2 font-medium">
            {row.original.is_pinned && <Pin className="h-3.5 w-3.5 text-primary" />}
            <span>{row.original.title}</span>
          </div>
          <div className="line-clamp-2 text-xs text-muted-foreground">{row.original.body}</div>
        </div>
      ),
    },
    {
      id: 'course',
      header: 'Course',
      cell: ({ row }) => (
        <span className="text-sm">{row.original.course_id?.title ?? 'Course'}</span>
      ),
    },
    {
      id: 'author',
      header: 'Author',
      cell: ({ row }) => (
        <span className="text-sm">{row.original.author_id?.full_name ?? 'Instructor'}</span>
      ),
    },
    {
      accessorKey: 'created_at',
      header: 'Posted',
      cell: ({ row }) => (
        <Badge variant="outline" className="text-xs">
          {row.original.created_at ? new Date(row.original.created_at).toLocaleDateString() : '—'}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setDeleteTarget(row.original)}
          title="Delete announcement"
        >
          <Trash2 className="h-4 w-4 text-destructive" />
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Course Announcements"
        description="Post course-wide updates and pinned notices for enrolled students."
        action={
          <Button onClick={() => navigate('/announcements/new')}>
            <Plus className="mr-2 h-4 w-4" />
            New Announcement
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={data?.announcements ?? []}
        isLoading={isLoading}
        searchPlaceholder="Search announcements..."
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Announcement"
        description={`Delete "${deleteTarget?.title ?? ''}"?`}
        confirmLabel="Delete"
        variant="destructive"
        isLoading={isDeleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
