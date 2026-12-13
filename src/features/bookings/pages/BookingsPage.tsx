import { useState } from 'react'
import { Link } from 'react-router-dom'

import { toErrorMessage } from '@/api/errors'
import { Button } from '@/components/Button'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { formatUsd } from '@/lib/format'
import { paths } from '@/routes/paths'

import { BookingStatusBadge } from '../components/BookingStatusBadge'
import { useBookings, usePruneMissingBookings } from '../hooks'
import { listLocalBookingIds } from '../storage'

import type { Booking } from '@/types'
import type { UseQueryResult } from '@tanstack/react-query'

function BookingListRow({ booking }: { booking: Booking }) {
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

function BookingQueryRow({ query }: { query: UseQueryResult<Booking> }) {
  if (query.isPending) {
    return (
      <li className="rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3 text-sm text-slate-400">
        Loading booking…
      </li>
    )
  }

  if (query.isError) {
    // 404s are filtered out by the parent (pruned dead IDs); anything else
    // is transient, so show a compact retry row instead of a full error card.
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
  return <BookingListRow booking={query.data} />
}

export function BookingsPage() {
  // No list endpoint exists; show bookings created in this browser.
  const [bookingIds] = useState(listLocalBookingIds)
  const queries = useBookings(bookingIds)
  const missingIds = usePruneMissingBookings(bookingIds, queries)

  const visibleCount = bookingIds.filter((id) => !missingIds.has(id)).length
  const isLoading = queries.some((query) => query.isPending)
  const showEmpty = bookingIds.length === 0 || (visibleCount === 0 && !isLoading)

  return (
    <div>
      <PageHeader title="Bookings" description="Track your reserved and confirmed bookings." />

      {showEmpty ? (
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
          {bookingIds.map((bookingId, index) => {
            if (missingIds.has(bookingId)) return null
            const query = queries[index]
            return query ? <BookingQueryRow key={bookingId} query={query} /> : null
          })}
        </ul>
      )}
    </div>
  )
}
