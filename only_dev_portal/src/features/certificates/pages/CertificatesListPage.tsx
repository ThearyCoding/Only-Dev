import type { ColumnDef } from '@tanstack/react-table';
import { Award, Ban, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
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
  useGetManageCertificatesQuery,
  useRevokeCertificateMutation,
} from '@/features/certificates/api/certificatesApi';
import type { CertificateRecord } from '@/features/certificates/types';
import { PERMISSIONS } from '@/lib/permissions';

export function CertificatesListPage() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [revokeTarget, setRevokeTarget] = useState<CertificateRecord | null>(null);

  const { data, isLoading } = useGetManageCertificatesQuery({
    page,
    limit: 10,
    status: statusFilter === 'ALL' ? undefined : statusFilter,
  });

  const [revokeCertificate, { isLoading: isRevoking }] = useRevokeCertificateMutation();

  const handleConfirmRevoke = async () => {
    if (!revokeTarget) return;
    try {
      await revokeCertificate(revokeTarget._id).unwrap();
      toast.success(`Revoked certificate ${revokeTarget.certificate_code}`);
      setRevokeTarget(null);
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ||
        'Failed to revoke certificate';
      toast.error(message);
    }
  };

  const columns = useMemo<ColumnDef<CertificateRecord>[]>(
    () => [
      {
        accessorKey: 'certificate_code',
        header: 'Certificate Code',
        cell: ({ row }) => (
          <div className="flex items-center gap-2 font-mono text-xs font-semibold">
            <Award className="h-4 w-4 text-amber-500 shrink-0" />
            {row.original.certificate_code}
          </div>
        ),
      },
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
        accessorKey: 'issued_by',
        header: 'Source',
        cell: ({ row }) => (
          <Badge variant="outline" className="capitalize">
            {row.original.issued_by}
          </Badge>
        ),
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
        title="Certificates"
        description="Manage issued course completion certificates and issue manual awards."
        actionPermission={PERMISSIONS.ENROLLMENTS_MANAGE_ANY}
        action={
          <Button asChild>
            <Link to="/certificates/issue">
              <Plus className="h-4 w-4" />
              Issue Certificate
            </Link>
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={data?.certificates ?? []}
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
        emptyMessage="No certificates issued yet."
      />

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        onOpenChange={(open) => !open && setRevokeTarget(null)}
        title="Revoke Certificate"
        description={`Revoke certificate ${revokeTarget?.certificate_code} for ${revokeTarget?.user_id?.email}?`}
        confirmLabel="Revoke Certificate"
        isLoading={isRevoking}
        onConfirm={handleConfirmRevoke}
      />
    </div>
  );
}
