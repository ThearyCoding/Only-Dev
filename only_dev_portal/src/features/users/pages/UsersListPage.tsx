import type { ColumnDef } from '@tanstack/react-table';
import { Ban, CheckCircle2, MoreHorizontal, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/components/shared/DataTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { PermissionGate } from '@/components/shared/PermissionGate';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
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
import { useGetRolesQuery } from '@/features/roles/api/rolesApi';
import { useGetUsersQuery, useToggleUserBanMutation } from '@/features/users/api/usersApi';
import { UserManageDialog } from '@/features/users/components/UserManageDialog';
import type { UserRecord } from '@/features/users/types';
import { PERMISSIONS } from '@/lib/permissions';
import { getInitials } from '@/lib/utils';

export function UsersListPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  const [managingUser, setManagingUser] = useState<UserRecord | null>(null);
  const [banTarget, setBanTarget] = useState<UserRecord | null>(null);

  const { data: roles = [] } = useGetRolesQuery();
  const { data, isLoading } = useGetUsersQuery({
    page,
    limit: 10,
    search: search.trim() || undefined,
    role: roleFilter === 'ALL' ? undefined : roleFilter,
  });

  const [toggleBan, { isLoading: isTogglingBan }] = useToggleUserBanMutation();

  const handleConfirmBan = async () => {
    if (!banTarget) return;
    const isBanned = banTarget.is_active;
    try {
      const res = await toggleBan({ id: banTarget._id, isBanned }).unwrap();
      toast.success(res.message);
      setBanTarget(null);
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ||
        'Failed to update account status';
      toast.error(message);
    }
  };

  const columns = useMemo<ColumnDef<UserRecord>[]>(
    () => [
      {
        accessorKey: 'full_name',
        header: 'User',
        cell: ({ row }) => {
          const user = row.original;
          return (
            <div className="flex items-center gap-3">
              <Avatar className="h-8 w-8">
                <AvatarImage src={user.avatar_url} alt={user.full_name} />
                <AvatarFallback>{getInitials(user.full_name)}</AvatarFallback>
              </Avatar>
              <div>
                <div className="font-medium">{user.full_name}</div>
                <div className="text-xs text-muted-foreground">{user.email}</div>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: 'role',
        header: 'Role',
        cell: ({ row }) => <Badge variant="secondary">{row.original.role}</Badge>,
      },
      {
        accessorKey: 'custom_permissions',
        header: 'Overrides',
        cell: ({ row }) => {
          const count = row.original.custom_permissions?.length ?? 0;
          return count > 0 ? (
            <Badge variant="outline">+{count} custom</Badge>
          ) : (
            <span className="text-xs text-muted-foreground">—</span>
          );
        },
      },
      {
        accessorKey: 'is_active',
        header: 'Status',
        cell: ({ row }) => (
          <StatusBadge status={row.original.is_active ? 'active' : 'banned'} />
        ),
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => {
          const user = row.original;
          return (
            <PermissionGate permission={[PERMISSIONS.USERS_MANAGE_ROLES, PERMISSIONS.USERS_BAN]}>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="User actions">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <PermissionGate permission={PERMISSIONS.USERS_MANAGE_ROLES}>
                    <DropdownMenuItem onClick={() => setManagingUser(user)}>
                      <ShieldCheck className="h-4 w-4" />
                      Manage role &amp; permissions
                    </DropdownMenuItem>
                  </PermissionGate>
                  <PermissionGate permission={PERMISSIONS.USERS_BAN}>
                    <DropdownMenuItem
                      onClick={() => setBanTarget(user)}
                      className={
                        user.is_active
                          ? 'text-destructive focus:text-destructive'
                          : 'text-emerald-600 focus:text-emerald-600'
                      }
                    >
                      {user.is_active ? (
                        <>
                          <Ban className="h-4 w-4" />
                          Suspend account
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          Reactivate account
                        </>
                      )}
                    </DropdownMenuItem>
                  </PermissionGate>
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
        title="Users"
        description="Browse platform accounts, assign roles, and moderate access."
      />

      <DataTable
        columns={columns}
        data={data?.users ?? []}
        isLoading={isLoading}
        searchPlaceholder="Search by name or email..."
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        toolbar={
          <Select
            value={roleFilter}
            onValueChange={(val) => {
              setRoleFilter(val);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[180px] bg-card">
              <SelectValue placeholder="Filter by role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Roles</SelectItem>
              {roles.map((r) => (
                <SelectItem key={r._id} value={r.name}>
                  {r.display_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
        serverPagination={{
          page: data?.page ?? page,
          totalPages: data?.total_pages ?? 1,
          total: data?.total ?? 0,
          onPageChange: setPage,
        }}
        emptyMessage="No users match your filters."
      />

      <UserManageDialog
        open={Boolean(managingUser)}
        onOpenChange={(open) => !open && setManagingUser(null)}
        user={managingUser}
      />

      <ConfirmDialog
        open={Boolean(banTarget)}
        onOpenChange={(open) => !open && setBanTarget(null)}
        title={banTarget?.is_active ? 'Suspend User Account' : 'Reactivate User Account'}
        description={
          banTarget?.is_active
            ? `Are you sure you want to suspend ${banTarget?.email}? They will no longer be able to sign in.`
            : `Reactivate ${banTarget?.email} so they can access the platform again?`
        }
        confirmLabel={banTarget?.is_active ? 'Suspend User' : 'Reactivate User'}
        variant={banTarget?.is_active ? 'destructive' : 'default'}
        isLoading={isTogglingBan}
        onConfirm={handleConfirmBan}
      />
    </div>
  );
}
