import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { FormPageLayout } from '@/components/shared/FormPageLayout';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  useGetAvailablePermissionsQuery,
  useGetRolesQuery,
} from '@/features/roles/api/rolesApi';
import {
  useGetUserByIdQuery,
  useUpdateCustomPermissionsMutation,
  useUpdateUserRoleMutation,
} from '@/features/users/api/usersApi';
import type { UserRecord } from '@/features/users/types';

function UserManageForm({ user }: { user: UserRecord }) {
  const navigate = useNavigate();
  const { data: roles = [] } = useGetRolesQuery();
  const { data: availablePermissions = [] } = useGetAvailablePermissionsQuery();

  const [updateRole, { isLoading: isUpdatingRole }] = useUpdateUserRoleMutation();
  const [updatePermissions, { isLoading: isUpdatingPerms }] = useUpdateCustomPermissionsMutation();
  const isSubmitting = isUpdatingRole || isUpdatingPerms;

  const [selectedRole, setSelectedRole] = useState(user.role);
  const [customPermissions, setCustomPermissions] = useState<string[]>(
    user.custom_permissions ?? [],
  );

  const togglePermission = (key: string) => {
    setCustomPermissions((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (selectedRole && selectedRole !== user.role) {
        await updateRole({ id: user._id, role: selectedRole }).unwrap();
      }
      await updatePermissions({
        id: user._id,
        customPermissions,
      }).unwrap();
      toast.success(`Updated access for ${user.full_name}`);
      navigate('/users');
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ||
        'Failed to update user access';
      toast.error(message);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-5">
      <div className="space-y-2">
        <Label>Assigned Role</Label>
        <Select value={selectedRole} onValueChange={setSelectedRole}>
          <SelectTrigger>
            <SelectValue placeholder="Select a role" />
          </SelectTrigger>
          <SelectContent>
            {roles.map((role) => (
              <SelectItem key={role._id} value={role.name}>
                {role.display_name} ({role.name})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Custom Permission Overrides</Label>
        <p className="text-xs text-muted-foreground">
          Grant additional permissions to this user on top of their role.
        </p>
        <div className="grid gap-2 sm:grid-cols-2 rounded-md border p-4">
          {availablePermissions.map((perm) => (
            <label
              key={perm.key}
              className="flex items-start gap-2 rounded-md p-1.5 text-sm hover:bg-muted/50 cursor-pointer"
            >
              <Checkbox
                checked={customPermissions.includes(perm.key)}
                onCheckedChange={() => togglePermission(perm.key)}
                className="mt-0.5"
              />
              <div className="leading-tight">
                <div className="font-medium text-xs">{perm.name}</div>
                <div className="text-[11px] text-muted-foreground">{perm.key}</div>
              </div>
            </label>
          ))}
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="outline" onClick={() => navigate('/users')} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Save Access
        </Button>
      </div>
    </form>
  );
}

export function UserManagePage() {
  const { id = '' } = useParams<{ id: string }>();
  const { data: user, isLoading } = useGetUserByIdQuery(id, { skip: !id });

  if (isLoading || !user) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <FormPageLayout
      backTo="/users"
      backLabel="Back to Users"
      title={`Manage Access: ${user.full_name}`}
      description={user.email}
      maxWidthClass="max-w-4xl"
    >
      <UserManageForm key={user._id} user={user} />
    </FormPageLayout>
  );
}
