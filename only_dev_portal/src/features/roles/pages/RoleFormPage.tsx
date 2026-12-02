import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { FormPageLayout } from '@/components/shared/FormPageLayout';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  useCreateRoleMutation,
  useGetAvailablePermissionsQuery,
  useGetRolesQuery,
  useUpdateRoleMutation,
} from '@/features/roles/api/rolesApi';
import type { PermissionDefinition } from '@/features/roles/types';

const roleSchema = z.object({
  name: z
    .string()
    .min(2, 'Role key is required')
    .regex(/^[A-Z0-9_]+$/, 'Use uppercase letters, numbers, and underscores only'),
  displayName: z.string().min(2, 'Display name is required'),
  description: z.string().optional(),
  permissions: z.array(z.string()),
});

type RoleFormValues = z.infer<typeof roleSchema>;

export function RoleFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const { data: roles = [], isLoading: isFetchingRoles } = useGetRolesQuery(undefined, {
    skip: !isEditing,
  });
  const role = isEditing ? roles.find((r) => r._id === id) : undefined;

  const { data: availablePermissions = [] } = useGetAvailablePermissionsQuery();
  const [createRole, { isLoading: isCreating }] = useCreateRoleMutation();
  const [updateRole, { isLoading: isUpdating }] = useUpdateRoleMutation();
  const isSubmitting = isCreating || isUpdating;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<RoleFormValues>({
    resolver: zodResolver(roleSchema),
    defaultValues: {
      name: '',
      displayName: '',
      description: '',
      permissions: [],
    },
  });

  useEffect(() => {
    if (role) {
      reset({
        name: role.name,
        displayName: role.display_name,
        description: role.description ?? '',
        permissions: role.permissions ?? [],
      });
    }
  }, [role, reset]);

  const selectedPermissions = watch('permissions');

  const groupedPermissions = useMemo(() => {
    const groups: Record<string, PermissionDefinition[]> = {};
    for (const perm of availablePermissions) {
      if (!groups[perm.category]) groups[perm.category] = [];
      groups[perm.category].push(perm);
    }
    return Object.entries(groups);
  }, [availablePermissions]);

  const togglePermission = (key: string) => {
    const next = selectedPermissions.includes(key)
      ? selectedPermissions.filter((p) => p !== key)
      : [...selectedPermissions, key];
    setValue('permissions', next, { shouldDirty: true });
  };

  const toggleCategory = (perms: PermissionDefinition[]) => {
    const keys = perms.map((p) => p.key);
    const allSelected = keys.every((k) => selectedPermissions.includes(k));
    const next = allSelected
      ? selectedPermissions.filter((p) => !keys.includes(p))
      : Array.from(new Set([...selectedPermissions, ...keys]));
    setValue('permissions', next, { shouldDirty: true });
  };

  const onSubmit = async (values: RoleFormValues) => {
    try {
      if (id) {
        await updateRole({
          id,
          displayName: values.displayName,
          description: values.description,
          permissions: values.permissions,
        }).unwrap();
        toast.success(`Updated role "${values.displayName}"`);
      } else {
        await createRole(values).unwrap();
        toast.success(`Created role "${values.displayName}"`);
      }
      navigate('/roles');
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to save role';
      toast.error(message);
    }
  };

  if (isEditing && isFetchingRoles) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const isWildcard = selectedPermissions.includes('*');

  return (
    <FormPageLayout
      backTo="/roles"
      backLabel="Back to Roles & RBAC"
      title={isEditing ? `Edit Role: ${role?.display_name ?? ''}` : 'Create Custom Role'}
      description="Configure role metadata and granular RBAC permissions."
      maxWidthClass="max-w-4xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="role-name">Role Key</Label>
            <Input
              id="role-name"
              placeholder="CONTENT_MANAGER"
              disabled={isEditing}
              {...register('name')}
            />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="role-display">Display Name</Label>
            <Input id="role-display" placeholder="Content Manager" {...register('displayName')} />
            {errors.displayName && (
              <p className="text-xs text-destructive">{errors.displayName.message}</p>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="role-desc">Description</Label>
          <Textarea
            id="role-desc"
            rows={2}
            placeholder="Describe what this role can manage..."
            {...register('description')}
          />
        </div>

        <div className="space-y-3">
          <Label>Permissions</Label>
          {isWildcard ? (
            <div className="rounded-md border bg-muted/50 p-3 text-xs text-muted-foreground">
              This role has wildcard (<code>*</code>) access to all platform permissions.
            </div>
          ) : (
            <div className="space-y-5 rounded-md border p-4">
              {groupedPermissions.map(([category, perms]) => {
                const allChecked = perms.every((p) => selectedPermissions.includes(p.key));
                return (
                  <div key={category} className="space-y-2">
                    <div className="flex items-center justify-between border-b pb-1">
                      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        {category}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleCategory(perms)}
                        className="text-xs font-medium text-primary hover:underline cursor-pointer"
                      >
                        {allChecked ? 'Clear all' : 'Select all'}
                      </button>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {perms.map((perm) => (
                        <label
                          key={perm.key}
                          className="flex items-start gap-2 rounded-md p-1.5 text-sm hover:bg-muted/50 cursor-pointer"
                        >
                          <Checkbox
                            checked={selectedPermissions.includes(perm.key)}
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
                );
              })}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={() => navigate('/roles')}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEditing ? 'Save Changes' : 'Create Role'}
          </Button>
        </div>
      </form>
    </FormPageLayout>
  );
}
