import type { ReactNode } from 'react';
import { useAppSelector } from '@/app/hooks';
import { hasPermission, resolveEffectivePermissions } from '@/lib/permissions';

interface PermissionGateProps {
  permission?: string | string[];
  fallback?: ReactNode;
  children: ReactNode;
}

export function PermissionGate({ permission, fallback = null, children }: PermissionGateProps) {
  const user = useAppSelector((state) => state.auth.user);
  const effectivePermissions = resolveEffectivePermissions(user?.role, user?.custom_permissions);

  if (!hasPermission(effectivePermissions, permission, user?.role)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
