import { useState } from 'react'
import { Link } from 'react-router-dom'

import { toErrorMessage } from '@/api/errors'
import { Badge } from '@/components/Badge'
import { Button } from '@/components/Button'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { useBookings, usePruneMissingBookings } from '@/features/bookings/hooks'
import { listLocalBookingIds } from '@/features/bookings/storage'
import { formatUsd } from '@/lib/format'
import { paths } from '@/routes/paths'

import type { Booking, PaymentStatus } from '@/types'
import type { UseQueryResult } from '@tanstack/react-query'

const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  INITIATED: 'Initiated',
  SUCCEEDED: 'Succeeded',
  FAILED: 'Failed',
}

function PaymentRows({ booking }: { booking: Booking }) {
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

function BookingPaymentsQueryRow({ query }: { query: UseQueryResult<Booking> }) {
  if (query.isPending) {
    return (
      <li className="rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3 text-sm text-slate-400">
        Loading payments…
      </li>
    )
  }

  if (query.isError) {
    // 404s are filtered out by the parent (pruned dead IDs).
    return (
      <li className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/5 px-4 py-3">
        <span role="alert" className="text-sm text-rose-300">
          {toErrorMessage(query.error)}
        </span>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            void query.refetch()
          }}
        >
          Try again
        </Button>
      </li>
    )
  }

  if (!query.data) return null
  return <PaymentRows booking={query.data} />
}

export function PaymentsPage() {
  // Payments live on bookings; there is no payments list endpoint.
  const [bookingIds] = useState(listLocalBookingIds)
  const queries = useBookings(bookingIds)
  const missingIds = usePruneMissingBookings(bookingIds, queries)

  const isLoading = queries.some((query) => query.isPending)
  const paymentCount = queries.reduce((sum, query) => sum + (query.data?.payments.length ?? 0), 0)
  const visibleErrorCount = queries.filter(
    (query, index) => query.isError && !missingIds.has(bookingIds[index] ?? ''),
  ).length
  const showEmpty =
    bookingIds.length === 0 || (!isLoading && paymentCount === 0 && visibleErrorCount === 0)

  return (
    <div>
      <PageHeader
        title="Payments"
        description="Review payment attempts for your bookings (simulated gateway)."
      />

      {showEmpty ? (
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
          {bookingIds.map((bookingId, index) => {
            if (missingIds.has(bookingId)) return null
            const query = queries[index]
            return query ? <BookingPaymentsQueryRow key={bookingId} query={query} /> : null
          })}
        </ul>
      )}
    </div>
  )
}
