import type { ColumnDef } from '@tanstack/react-table';
import { Bell, Send } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DataTable } from '@/components/shared/DataTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useGetNotificationLogsQuery } from '@/features/notifications/api/notificationsApi';
import type { NotificationLogRecord } from '@/features/notifications/types';
import { PERMISSIONS } from '@/lib/permissions';

export function NotificationsListPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useGetNotificationLogsQuery({ page, limit: 10 });

  const columns = useMemo<ColumnDef<NotificationLogRecord>[]>(
    () => [
      {
        accessorKey: 'title',
        header: 'Notification',
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex items-start gap-2.5">
              <Bell className="h-4 w-4 text-primary mt-0.5 shrink-0" />
              <div className="min-w-0">
                <div className="font-medium">{item.title}</div>
                <div className="text-xs text-muted-foreground line-clamp-1">{item.body}</div>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: 'target_type',
        header: 'Target',
        cell: ({ row }) => (
          <Badge variant="outline" className="capitalize">
            {row.original.target_type}
          </Badge>
        ),
      },
      {
        accessorKey: 'success_count',
        header: 'Delivered',
        cell: ({ row }) => (
          <span className="text-sm">
            {row.original.success_count} / {row.original.tokens_count} devices
          </span>
        ),
      },
      {
        id: 'sent_by',
        header: 'Sent By',
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {row.original.sent_by?.full_name ?? 'System'}
          </span>
        ),
      },
    ],
    [],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Push Notifications"
        description="Send broadcast or targeted push notifications to mobile app users."
        actionPermission={PERMISSIONS.USERS_MANAGE_ROLES}
        action={
          <Button asChild>
            <Link to="/notifications/send">
              <Send className="h-4 w-4" />
              Send Notification
            </Link>
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={data?.logs ?? []}
        isLoading={isLoading}
        searchPlaceholder="Filter notifications..."
        serverPagination={{
          page: data?.page ?? page,
          totalPages: data?.total_pages ?? 1,
          total: data?.total ?? 0,
          onPageChange: setPage,
        }}
        emptyMessage="No push notifications sent yet."
      />
    </div>
  );
}
