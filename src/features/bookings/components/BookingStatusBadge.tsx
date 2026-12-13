import { Badge } from '@/components/Badge'

import type { BookingStatus } from '@/types'

const STATUS_LABELS: Record<BookingStatus, string> = {
  PENDING_PAYMENT: 'Pending payment',
  CONFIRMED: 'Confirmed',
  FAILED: 'Failed',
}

interface BookingStatusBadgeProps {
  status: BookingStatus
}

export function BookingStatusBadge({ status }: BookingStatusBadgeProps) {
  const tone =
    status === 'CONFIRMED'
      ? 'success'
      : status === 'PENDING_PAYMENT'
        ? 'warning'
        : status === 'FAILED'
          ? 'danger'
          : 'neutral'

  return <Badge tone={tone}>{STATUS_LABELS[status]}</Badge>
}
