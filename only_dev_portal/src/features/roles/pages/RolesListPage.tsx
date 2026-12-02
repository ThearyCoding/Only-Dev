import type { ColumnDef } from '@tanstack/react-table';
import { MoreHorizontal, Pencil, Plus, Shield, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/components/shared/DataTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { PermissionGate } from '@/components/shared/PermissionGate';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useDeleteRoleMutation, useGetRolesQuery } from '@/features/roles/api/rolesApi';
import { RoleFormDialog } from '@/features/roles/components/RoleFormDialog';
import type { Role } from '@/features/roles/types';
import { PERMISSIONS } from '@/lib/permissions';

export function RolesListPage() {
  const { data: roles = [], isLoading } = useGetRolesQuery();
  const [deleteRole, { isLoading: isDeleting }] = useDeleteRoleMutation();

  const [formOpen, setFormOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [deletingRole, setDeletingRole] = useState<Role | null>(null);

  const handleCreate = () => {
    setEditingRole(null);
    setFormOpen(true);
  };

  const handleEdit = (role: Role) => {
    setEditingRole(role);
    setFormOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingRole) return;
    try {
      await deleteRole(deletingRole._id).unwrap();
      toast.success(`Deleted role "${deletingRole.display_name}"`);
      setDeletingRole(null);
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to delete role';
      toast.error(message);
    }
  };

  const columns = useMemo<ColumnDef<Role>[]>(
    () => [
      {
        accessorKey: 'display_name',
        header: 'Role',
        cell: ({ row }) => {
          const role = row.original;
          return (
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-muted-foreground shrink-0" />
              <div>
                <div className="font-medium">{role.display_name}</div>
                <div className="text-xs text-muted-foreground">{role.name}</div>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: 'description',
        header: 'Description',
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground line-clamp-1">
            {row.original.description || '—'}
          </span>
        ),
      },
      {
        accessorKey: 'permissions',
        header: 'Permissions',
        cell: ({ row }) => {
          const perms = row.original.permissions ?? [];
          if (perms.includes('*')) {
            return <Badge>All (*)</Badge>;
          }
          return <Badge variant="secondary">{perms.length} permissions</Badge>;
        },
      },
      {
        accessorKey: 'is_system',
        header: 'Type',
        cell: ({ row }) =>
          row.original.is_system ? (
            <Badge variant="outline">System</Badge>
          ) : (
            <Badge variant="secondary">Custom</Badge>
          ),
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => {
          const role = row.original;
          return (
            <PermissionGate permission={PERMISSIONS.ROLES_MANAGE}>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Role actions">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => handleEdit(role)}>
                    <Pencil className="h-4 w-4" />
                    Edit permissions
                  </DropdownMenuItem>
                  {!role.is_system && (
                    <DropdownMenuItem
                      onClick={() => setDeletingRole(role)}
                      className="text-destructive focus:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete role
                    </DropdownMenuItem>
                  )}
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
        title="Roles & RBAC"
        description="Manage system and custom roles along with granular platform permissions."
        actionPermission={PERMISSIONS.ROLES_MANAGE}
        action={
          <Button onClick={handleCreate}>
            <Plus className="h-4 w-4" />
            Create Role
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={roles}
        isLoading={isLoading}
        searchPlaceholder="Filter roles..."
        emptyMessage="No roles found."
      />

      <RoleFormDialog open={formOpen} onOpenChange={setFormOpen} role={editingRole} />

      <ConfirmDialog
        open={Boolean(deletingRole)}
        onOpenChange={(open) => !open && setDeletingRole(null)}
        title="Delete Custom Role"
        description={`Are you sure you want to delete "${deletingRole?.display_name}"? Users assigned this role should be reassigned first.`}
        confirmLabel="Delete Role"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
