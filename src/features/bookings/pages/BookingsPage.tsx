import { useState } from 'react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/Button'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { LoadingState } from '@/components/LoadingState'
import { PageHeader } from '@/components/PageHeader'
import { useApiError } from '@/hooks/useApiError'
import { formatUsd } from '@/lib/format'
import { paths } from '@/routes/paths'

import { BookingStatusBadge } from '../components/BookingStatusBadge'
import { useBooking } from '../hooks'
import { listLocalBookingIds } from '../storage'

import type { Booking } from '@/types'

function BookingRow({ bookingId }: { bookingId: string }) {
  const bookingQuery = useBooking(bookingId)
  const errorMessage = useApiError(bookingQuery.error)

  if (bookingQuery.isPending) {
    return <LoadingState message="Loading booking…" />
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

  const booking: Booking | undefined = bookingQuery.data
  if (!booking) return null

  const seatLabels = booking.seats.map((seat) => seat.label).join(', ')

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 font-medium text-white">
          {booking.booking_reference}
          <BookingStatusBadge status={booking.status} />
        </p>
        <p className="mt-0.5 truncate text-sm text-slate-400">
          {booking.seats.length} seat(s): {seatLabels}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <span className="font-semibold text-slate-100">
          {formatUsd(booking.total_amount_dollar)}
        </span>
        <Link to={paths.bookingDetail(booking.id)}>
          <Button size="sm" variant="secondary">
            {booking.status === 'PENDING_PAYMENT' ? 'Continue to payment' : 'View booking'}
          </Button>
        </Link>
      </div>
    </li>
  )
}

export function BookingsPage() {
  // No list endpoint exists; show bookings created in this browser.
  const [bookingIds] = useState(listLocalBookingIds)

  return (
    <div>
      <PageHeader title="Bookings" description="Track your reserved and confirmed bookings." />

      {bookingIds.length === 0 ? (
        <EmptyState
          title="No bookings yet"
          description="Pick seats for an event and hold them — your bookings from this browser will appear here."
          action={
            <Link to={paths.events}>
              <Button>Browse events</Button>
            </Link>
          }
        />
      ) : (
        <ul className="space-y-3">
          {bookingIds.map((bookingId) => (
            <BookingRow key={bookingId} bookingId={bookingId} />
          ))}
        </ul>
      )}
    </div>
  )
}
