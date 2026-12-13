import { Badge } from '@/shared/ui/badge'
import { cn } from '@/shared/lib/utils'
import type { RentalApplicationStatus } from '../api/rental-application-api'

const STATUS_META: Record<
  RentalApplicationStatus,
  { label: string; className: string }
> = {
  pending: {
    label: 'Đang chờ',
    className: 'bg-warning-soft text-warning-strong border-warning/30',
  },
  accepted: {
    label: 'Đã chấp nhận',
    className: 'bg-success-soft text-success-strong border-success/30',
  },
  rejected: {
    label: 'Đã từ chối',
    className: 'bg-surface-muted text-muted border-border',
  },
}

export function ApplicationStatusBadge({
  status,
}: {
  status: RentalApplicationStatus
}): React.ReactElement {
  const meta = STATUS_META[status]
  return (
    <Badge
      variant="outline"
      className={cn('whitespace-nowrap shrink-0', meta.className)}
    >
      {meta.label}
    </Badge>
  )
}
