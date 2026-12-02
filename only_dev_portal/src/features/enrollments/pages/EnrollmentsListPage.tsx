import type { ColumnDef } from '@tanstack/react-table';
import { Ban, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/components/shared/DataTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  useGetManageEnrollmentsQuery,
  useRevokeEnrollmentMutation,
} from '@/features/enrollments/api/enrollmentsApi';
import { GrantEnrollmentDialog } from '@/features/enrollments/components/GrantEnrollmentDialog';
import type { EnrollmentRecord } from '@/features/enrollments/types';
import { PERMISSIONS } from '@/lib/permissions';

export function EnrollmentsListPage() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [grantOpen, setGrantOpen] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState<EnrollmentRecord | null>(null);

  const { data, isLoading } = useGetManageEnrollmentsQuery({
    page,
    limit: 10,
    status: statusFilter === 'ALL' ? undefined : statusFilter,
  });

  const [revokeEnrollment, { isLoading: isRevoking }] = useRevokeEnrollmentMutation();

  const handleConfirmRevoke = async () => {
    if (!revokeTarget) return;
    try {
      await revokeEnrollment(revokeTarget._id).unwrap();
      toast.success('Enrollment revoked');
      setRevokeTarget(null);
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to revoke enrollment';
      toast.error(message);
    }
  };

  const columns = useMemo<ColumnDef<EnrollmentRecord>[]>(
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
          <span className="font-medium">{row.original.course_id?.title ?? 'Deleted course'}</span>
        ),
      },
      {
        accessorKey: 'enrollment_type',
        header: 'Type',
        cell: ({ row }) => <Badge variant="outline">{row.original.enrollment_type}</Badge>,
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <StatusBadge
            status={row.original.status === 'revoked' ? 'banned' : row.original.status}
          />
        ),
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) =>
          row.original.status === 'active' ? (
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive"
              onClick={() => setRevokeTarget(row.original)}
            >
              <Ban className="h-3.5 w-3.5" />
              Revoke
            </Button>
          ) : null,
      },
    ],
    [],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Enrollments"
        description="View student enrollments, grant manual access, or revoke courses."
        actionPermission={PERMISSIONS.ENROLLMENTS_MANAGE_ANY}
        action={
          <Button onClick={() => setGrantOpen(true)}>
            <Plus className="h-4 w-4" />
            Grant Access
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={data?.enrollments ?? []}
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
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="revoked">Revoked</SelectItem>
            </SelectContent>
          </Select>
        }
        serverPagination={{
          page: data?.page ?? page,
          totalPages: data?.total_pages ?? 1,
          total: data?.total ?? 0,
          onPageChange: setPage,
        }}
        emptyMessage="No enrollments found."
      />

      <GrantEnrollmentDialog open={grantOpen} onOpenChange={setGrantOpen} />

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        onOpenChange={(open) => !open && setRevokeTarget(null)}
        title="Revoke Enrollment"
        description={`Revoke access to "${revokeTarget?.course_id?.title}" for ${revokeTarget?.user_id?.email}?`}
        confirmLabel="Revoke Access"
        isLoading={isRevoking}
        onConfirm={handleConfirmRevoke}
      />
    </div>
  );
}
