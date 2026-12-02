import { Badge, type BadgeProps } from '@/components/ui/badge';

const STATUS_VARIANTS: Record<string, { label: string; variant: BadgeProps['variant'] }> = {
  published: { label: 'Published', variant: 'success' },
  draft: { label: 'Draft', variant: 'secondary' },
  active: { label: 'Active', variant: 'success' },
  banned: { label: 'Banned', variant: 'destructive' },
  processing: { label: 'Processing', variant: 'warning' },
  pending: { label: 'Pending', variant: 'warning' },
  approved: { label: 'Approved', variant: 'default' },
  paid: { label: 'Paid', variant: 'success' },
  rejected: { label: 'Rejected', variant: 'destructive' },
  hidden: { label: 'Hidden', variant: 'secondary' },
  ready: { label: 'Ready', variant: 'success' },
  failed: { label: 'Failed', variant: 'destructive' },
};

interface StatusBadgeProps {
  status: string;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const normalized = status.toLowerCase();
  const config = STATUS_VARIANTS[normalized] ?? { label: status, variant: 'outline' as const };
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
