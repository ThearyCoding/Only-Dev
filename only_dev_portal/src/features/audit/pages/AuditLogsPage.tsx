import type { ColumnDef } from '@tanstack/react-table';
import { useState } from 'react';
import { DataTable } from '@/components/shared/DataTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useGetAuditLogsQuery } from '@/features/audit/api/auditApi';
import type { AuditLogRecord } from '@/features/audit/types';

export function AuditLogsPage() {
  const [resourceFilter, setResourceFilter] = useState<string>('all');
  const { data, isLoading } = useGetAuditLogsQuery({
    page: 1,
    limit: 50,
    ...(resourceFilter !== 'all' ? { resourceType: resourceFilter } : {}),
  });

  const columns: ColumnDef<AuditLogRecord>[] = [
    {
      accessorKey: 'created_at',
      header: 'Timestamp',
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-xs text-muted-foreground">
          {row.original.created_at ? new Date(row.original.created_at).toLocaleString() : '—'}
        </span>
      ),
    },
    {
      accessorKey: 'action',
      header: 'Action',
      cell: ({ row }) => (
        <Badge variant="outline" className="font-mono text-xs">
          {row.original.action}
        </Badge>
      ),
    },
    {
      accessorKey: 'resource_type',
      header: 'Resource',
      cell: ({ row }) => (
        <span className="capitalize text-sm">{row.original.resource_type}</span>
      ),
    },
    {
      id: 'actor',
      header: 'Actor',
      cell: ({ row }) => (
        <div className="text-sm">
          <div>{row.original.actor_id?.full_name ?? 'System'}</div>
          <div className="text-xs text-muted-foreground">{row.original.actor_id?.email ?? ''}</div>
        </div>
      ),
    },
    {
      accessorKey: 'summary',
      header: 'Summary',
      cell: ({ row }) => <div className="max-w-md text-sm">{row.original.summary}</div>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Logs"
        description="Track administrative and instructor activity across the platform."
      />

      <div className="flex items-center justify-between gap-4">
        <Select value={resourceFilter} onValueChange={setResourceFilter}>
          <SelectTrigger className="w-52">
            <SelectValue placeholder="Filter by resource" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Resources</SelectItem>
            <SelectItem value="certificate">Certificates</SelectItem>
            <SelectItem value="discussion">Discussions</SelectItem>
            <SelectItem value="course">Courses</SelectItem>
            <SelectItem value="role">Roles</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <DataTable
        columns={columns}
        data={data?.logs ?? []}
        isLoading={isLoading}
        searchPlaceholder="Search audit logs..."
      />
    </div>
  );
}
