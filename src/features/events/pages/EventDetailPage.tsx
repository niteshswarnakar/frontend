import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, CalendarDays, MapPin } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'

import { Badge } from '@/components/Badge'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { LoadingState } from '@/components/LoadingState'
import { PageHeader } from '@/components/PageHeader'
import { useApiError } from '@/hooks/useApiError'
import { SeatSelectionPage } from '@/features/seat-selection/pages/SeatSelectionPage'
import { formatDateTime } from '@/lib/format'
import { paths } from '@/routes/paths'

import type { TierAvailability } from '@/types'

import { TierAvailabilityList } from '../components/TierAvailabilityList'
import { useEvent } from '../hooks'
import { eventKeys } from '../keys'

function AvailabilityStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3 text-center">
      <p className="text-xl font-bold text-white">{value}</p>
      <p className="mt-0.5 text-xs text-slate-500">{label}</p>
    </div>
  )
}

function TotalsGrid({ totals }: { totals: TierAvailability }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Seat totals">
      <li>
        <AvailabilityStat label="Available" value={totals.available} />
      </li>
      <li>
        <AvailabilityStat label="Reserved" value={totals.reserved} />
      </li>
      <li>
        <AvailabilityStat label="Sold" value={totals.sold} />
      </li>
      <li>
        <AvailabilityStat label="Total" value={totals.total} />
      </li>
    </ul>
  )
}

export function EventDetailPage() {
  const { eventId } = useParams()
  const queryClient = useQueryClient()
  const eventQuery = useEvent(eventId)
  const errorMessage = useApiError(eventQuery.error)
  const event = eventQuery.data

  // Full refresh on entering the page: invalidate the cached event detail
  // so it refetches fresh (the embedded seat grid does the same for seats).
  useEffect(() => {
    if (!eventId) return
    void queryClient.invalidateQueries({ queryKey: eventKeys.detail(eventId) })
  }, [eventId, queryClient])

  if (!eventId) {
    return <ErrorState title="Missing event" message="No event selected." />
  }

  return (
    <div>
      <Link
        to={paths.events}
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        All events
      </Link>

      {eventQuery.isPending && <LoadingState message="Loading event…" />}

      {eventQuery.isError && errorMessage && (
        <ErrorState
          message={errorMessage}
          onRetry={() => {
            void eventQuery.refetch()
          }}
        />
      )}

      {event && (
        <>
          <PageHeader
            title={event.name}
            description="Ticket tiers, prices and live availability."
            actions={
              <Badge tone={event.status === 'PUBLISHED' ? 'success' : 'danger'}>
                {event.status.toLowerCase()}
              </Badge>
            }
          />

          <div className="flex flex-col gap-1.5 text-sm text-slate-400">
            <p className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
              {event.venue}
            </p>
            <p className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />
              <time dateTime={event.starts_at}>{formatDateTime(event.starts_at)}</time>
            </p>
          </div>

          <TotalsGrid totals={event.totals} />

          {event.status === 'PUBLISHED' ? (
            <div className="mt-8 grid items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
              {/* Ticket tiers compact in the side column so the seat grid
                  gets the main (center) area instead of being pushed down. */}
              <section
                aria-labelledby="tiers-heading"
                className="order-2 rounded-2xl border border-slate-800 bg-slate-900/60 p-4 lg:order-1 lg:sticky lg:top-20"
              >
                <h2 id="tiers-heading" className="mb-3 text-base font-semibold text-white">
                  Ticket tiers
                </h2>
                <TierAvailabilityList tiers={event.ticket_tiers} variant="compact" />
              </section>

              <section
                aria-labelledby="select-seats-heading"
                className="order-1 min-w-0 lg:order-2"
              >
                <SeatSelectionPage embedded />
              </section>
            </div>
          ) : (
            <>
              <section aria-labelledby="tiers-heading" className="mt-8">
                <h2 id="tiers-heading" className="mb-3 text-lg font-semibold text-white">
                  Ticket tiers
                </h2>
                {event.ticket_tiers.length === 0 ? (
                  <EmptyState
                    title="No ticket tiers yet"
                    description="Tickets for this event have not been released."
                  />
                ) : (
                  <TierAvailabilityList tiers={event.ticket_tiers} variant="full" />
                )}
              </section>
              <p className="mt-8 text-sm text-slate-500" role="status">
                This event is not available for booking.
              </p>
            </>
          )}
        </>
      )}
    </div>
  )
}
