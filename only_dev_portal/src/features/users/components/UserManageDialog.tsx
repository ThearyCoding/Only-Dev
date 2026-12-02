import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { FormDialog } from '@/components/shared/FormDialog';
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
  useUpdateCustomPermissionsMutation,
  useUpdateUserRoleMutation,
} from '@/features/users/api/usersApi';
import type { UserRecord } from '@/features/users/types';

interface UserManageFormProps {
  user: UserRecord;
  onClose: () => void;
}

function UserManageForm({ user, onClose }: UserManageFormProps) {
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

  const handleSave = async () => {
    try {
      if (selectedRole && selectedRole !== user.role) {
        await updateRole({ id: user._id, role: selectedRole }).unwrap();
      }
      await updatePermissions({
        id: user._id,
        customPermissions,
      }).unwrap();
      toast.success(`Updated access for ${user.full_name}`);
      onClose();
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ||
        'Failed to update user access';
      toast.error(message);
    }
  };

  return (
    <div className="space-y-4">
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
        <div className="max-h-60 space-y-2 overflow-y-auto rounded-md border p-3">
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

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button onClick={handleSave} disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Save Access
        </Button>
      </div>
    </div>
  );
}

interface UserManageDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: UserRecord | null;
}

export function UserManageDialog({ open, onOpenChange, user }: UserManageDialogProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Manage Access: ${user?.full_name ?? ''}`}
      description={user?.email}
      className="sm:max-w-xl"
    >
      {user && (
        <UserManageForm
          key={user._id}
          user={user}
          onClose={() => onOpenChange(false)}
        />
      )}
    </FormDialog>
  );
}
