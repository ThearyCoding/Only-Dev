import type { ReactNode } from 'react';
import { PermissionGate } from '@/components/shared/PermissionGate';

interface PageHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
  actionPermission?: string | string[];
}

export function PageHeader({ title, description, action, actionPermission }: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {action && (
        <PermissionGate permission={actionPermission}>
          <div className="shrink-0">{action}</div>
        </PermissionGate>
      )}
    </div>
  );
}
