import { Badge } from '@/components/ui/badge';
import { AppointmentStatus } from '@/types';

const STATUS_MAP: Record<
  AppointmentStatus,
  { label: string; variant: 'warning' | 'default' | 'success' | 'destructive' | 'secondary' }
> = {
  PENDING: { label: 'Pending', variant: 'warning' },
  CONFIRMED: { label: 'Confirmed', variant: 'default' },
  COMPLETED: { label: 'Completed', variant: 'success' },
  CANCELLED: { label: 'Cancelled', variant: 'destructive' },
  REJECTED: { label: 'Rejected', variant: 'secondary' },
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  const cfg = STATUS_MAP[status] || { label: status, variant: 'secondary' as const };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

