import type { ColumnDef } from '@tanstack/react-table';
import {
  Banknote,
  CheckCircle2,
  Clock,
  DollarSign,
  Download,
  MoreHorizontal,
  Plus,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useAppSelector } from '@/app/hooks';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/components/shared/DataTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { PermissionGate } from '@/components/shared/PermissionGate';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
  useGetEarningsSummaryQuery,
  useGetPayoutsQuery,
  useUpdatePayoutStatusMutation,
} from '@/features/payouts/api/payoutsApi';
import type { PayoutRecord } from '@/features/payouts/types';
import { PERMISSIONS } from '@/lib/permissions';

export function PayoutsListPage() {
  const accessToken = useAppSelector((state) => state.auth.accessToken);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isExporting, setIsExporting] = useState(false);
  const [actionTarget, setActionTarget] = useState<{
    payout: PayoutRecord;
    nextStatus: 'approved' | 'paid' | 'rejected';
  } | null>(null);

  const { data: summary } = useGetEarningsSummaryQuery();
  const { data, isLoading } = useGetPayoutsQuery({
    page,
    limit: 10,
    status: statusFilter === 'ALL' ? undefined : statusFilter,
  });

  const [updateStatus, { isLoading: isUpdating }] = useUpdatePayoutStatusMutation();

  const handleExportCsv = async () => {
    setIsExporting(true);
    try {
      const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1';
      const qs = statusFilter !== 'ALL' ? `?status=${encodeURIComponent(statusFilter)}` : '';
      const res = await fetch(`${baseUrl}/payouts/export/csv${qs}`, {
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'payouts.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Exported payouts.csv');
    } catch {
      toast.error('Failed to export payouts CSV');
    } finally {
      setIsExporting(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!actionTarget) return;
    try {
      await updateStatus({
        id: actionTarget.payout._id,
        status: actionTarget.nextStatus,
      }).unwrap();
      toast.success(`Payout marked as ${actionTarget.nextStatus}`);
      setActionTarget(null);
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ||
        'Failed to update payout status';
      toast.error(message);
    }
  };

  const columns = useMemo<ColumnDef<PayoutRecord>[]>(
    () => [
      {
        id: 'instructor',
        header: 'Instructor',
        cell: ({ row }) => {
          const inst = row.original.instructor_id;
          return (
            <div>
              <div className="font-medium">{inst?.full_name ?? 'Unknown'}</div>
              <div className="text-xs text-muted-foreground">{inst?.email ?? '—'}</div>
            </div>
          );
        },
      },
      {
        accessorKey: 'amount_usd',
        header: 'Amount',
        cell: ({ row }) => (
          <span className="font-semibold">${row.original.amount_usd.toFixed(2)}</span>
        ),
      },
      {
        accessorKey: 'payment_method',
        header: 'Method',
        cell: ({ row }) => (
          <Badge variant="outline" className="uppercase text-[10px]">
            {row.original.payment_method.replace('_', ' ')}
          </Badge>
        ),
      },
      {
        accessorKey: 'account_details',
        header: 'Account',
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {row.original.account_details || '—'}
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
          const payout = row.original;
          if (payout.status === 'paid' || payout.status === 'rejected') return null;
          return (
            <PermissionGate permission={PERMISSIONS.ENROLLMENTS_MANAGE_ANY}>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Payout actions">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {payout.status === 'pending' && (
                    <DropdownMenuItem
                      onClick={() => setActionTarget({ payout, nextStatus: 'approved' })}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Approve payout
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem
                    onClick={() => setActionTarget({ payout, nextStatus: 'paid' })}
                  >
                    <Banknote className="h-4 w-4" />
                    Mark as Paid
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setActionTarget({ payout, nextStatus: 'rejected' })}
                    className="text-destructive focus:text-destructive"
                  >
                    <XCircle className="h-4 w-4" />
                    Reject request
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
        title="Revenue & Payouts"
        description="Track course earnings (80% instructor share) and manage payout requests."
        actionPermission={PERMISSIONS.COURSES_CREATE}
        action={
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={handleExportCsv} disabled={isExporting}>
              <Download className="h-4 w-4" />
              {isExporting ? 'Exporting...' : 'Export CSV'}
            </Button>
            <Button asChild>
              <Link to="/payouts/request">
                <Plus className="h-4 w-4" />
                Request Payout
              </Link>
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Gross Sales</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${(summary?.gross_revenue_usd ?? 0).toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">Active USD course enrollments</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Net Share (80%)</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${(summary?.instructor_share_usd ?? 0).toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">
              Platform fee: ${(summary?.platform_fee_usd ?? 0).toFixed(2)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Pending / Approved</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${(summary?.pending_payouts_usd ?? 0).toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">
              Paid out: ${(summary?.total_paid_out_usd ?? 0).toFixed(2)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Available Balance</CardTitle>
            <Banknote className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">
              ${(summary?.available_balance_usd ?? 0).toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">Ready for withdrawal</p>
          </CardContent>
        </Card>
      </div>

      <DataTable
        columns={columns}
        data={data?.payouts ?? []}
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
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        }
        serverPagination={{
          page: data?.page ?? page,
          totalPages: data?.total_pages ?? 1,
          total: data?.total ?? 0,
          onPageChange: setPage,
        }}
        emptyMessage="No payout requests yet."
      />

      <ConfirmDialog
        open={Boolean(actionTarget)}
        onOpenChange={(open) => !open && setActionTarget(null)}
        title={`Mark Payout as ${actionTarget?.nextStatus ?? ''}`}
        description={`Confirm updating $${actionTarget?.payout.amount_usd.toFixed(2)} payout for ${actionTarget?.payout.instructor_id?.email} to "${actionTarget?.nextStatus}"?`}
        confirmLabel={`Confirm ${actionTarget?.nextStatus ?? ''}`}
        variant={actionTarget?.nextStatus === 'rejected' ? 'destructive' : 'default'}
        isLoading={isUpdating}
        onConfirm={handleConfirmAction}
      />
    </div>
  );
}
