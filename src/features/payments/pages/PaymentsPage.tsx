import { useState } from 'react'
import { Link } from 'react-router-dom'

import { Badge } from '@/components/Badge'
import { Button } from '@/components/Button'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { LoadingState } from '@/components/LoadingState'
import { PageHeader } from '@/components/PageHeader'
import { useApiError } from '@/hooks/useApiError'
import { listLocalBookingIds } from '@/features/bookings/storage'
import { useBooking } from '@/features/bookings/hooks'
import { formatUsd } from '@/lib/format'
import { paths } from '@/routes/paths'

import type { PaymentStatus } from '@/types'

const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  INITIATED: 'Initiated',
  SUCCEEDED: 'Succeeded',
  FAILED: 'Failed',
}

function BookingPayments({ bookingId }: { bookingId: string }) {
  const bookingQuery = useBooking(bookingId)
  const errorMessage = useApiError(bookingQuery.error)

  if (bookingQuery.isPending) {
    return <LoadingState message="Loading payments…" />
  }

  if (bookingQuery.isError && errorMessage) {
    return (
      <ErrorState
        message={errorMessage}
        onRetry={() => {
          void bookingQuery.refetch()
        }}
      />
    )
  }

  const booking = bookingQuery.data
  if (!booking || booking.payments.length === 0) return null

  return (
    <>
      {booking.payments.map((payment) => (
        <li
          key={payment.id}
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3"
        >
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Link
              to={paths.bookingDetail(booking.id)}
              className="font-medium text-slate-100 hover:underline"
            >
              {booking.booking_reference}
            </Link>
            <Badge
              tone={
                payment.status === 'SUCCEEDED'
                  ? 'success'
                  : payment.status === 'FAILED'
                    ? 'danger'
                    : 'neutral'
              }
            >
              {PAYMENT_STATUS_LABELS[payment.status]}
            </Badge>
            {payment.transaction_reference && (
              <span className="text-slate-500">{payment.transaction_reference}</span>
            )}
          </div>
          <span className="font-semibold text-slate-100">{formatUsd(payment.amount_dollar)}</span>
        </li>
      ))}
    </>
  )
}

export function PaymentsPage() {
  // Payments live on bookings; there is no payments list endpoint.
  const [bookingIds] = useState(listLocalBookingIds)

  return (
    <div>
      <PageHeader
        title="Payments"
        description="Review payment attempts for your bookings (simulated gateway)."
      />

      {bookingIds.length === 0 ? (
        <EmptyState
          title="No payments yet"
          description="Once you pay for a booking in this browser, its payment attempts will appear here."
          action={
            <Link to={paths.events}>
              <Button>Browse events</Button>
            </Link>
          }
        />
      ) : (
        <ul className="space-y-3">
          {bookingIds.map((bookingId) => (
            <BookingPayments key={bookingId} bookingId={bookingId} />
          ))}
        </ul>
      )}
    </div>
  )
}
