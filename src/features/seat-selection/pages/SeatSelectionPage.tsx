import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'

import { ErrorState } from '@/components/ErrorState'
import { LoadingState } from '@/components/LoadingState'
import { PageHeader } from '@/components/PageHeader'
import { useApiError } from '@/hooks/useApiError'

import { BookingSummary } from '../components/BookingSummary'
import { SeatMap } from '../components/SeatMap'
import { useEventSeats } from '../hooks'

const SEAT_POLL_INTERVAL_MS = 15_000

export function SeatSelectionPage() {
  const { eventId } = useParams()
  const seatsQuery = useEventSeats(eventId, { refetchInterval: SEAT_POLL_INTERVAL_MS })
  const errorMessage = useApiError(seatsQuery.error)

  const [selectedIds, setSelectedIds] = useState<string[]>([])

  const snapshot = seatsQuery.data
  const availableIds = useMemo(
    () =>
      new Set(
        (snapshot?.seats ?? [])
          .filter((seat) => seat.status === 'AVAILABLE')
          .map((seat) => seat.id),
      ),
    [snapshot],
  )

  const selectedSeats = useMemo(
    () =>
      (snapshot?.seats ?? []).filter(
        (seat) => availableIds.has(seat.id) && selectedIds.includes(seat.id),
      ),
    [snapshot, availableIds, selectedIds],
  )

  const toggleSeat = (seatId: string) => {
    setSelectedIds((previous) =>
      previous.includes(seatId) ? previous.filter((id) => id !== seatId) : [...previous, seatId],
    )
  }

  if (!eventId) {
    return <ErrorState message="No event selected." title="Missing event" />
  }

  return (
    <div>
      <PageHeader
        title="Select seats"
        description="Pick any available seat. Availability refreshes every 15 seconds."
      />

      {seatsQuery.isPending && <LoadingState message="Loading seats…" />}

      {seatsQuery.isError && errorMessage && (
        <ErrorState
          message={errorMessage}
          onRetry={() => {
            void seatsQuery.refetch()
          }}
        />
      )}

      {snapshot && (
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <SeatMap
              tiers={snapshot.tiers}
              seats={snapshot.seats}
              selectedIds={selectedIds}
              onToggle={toggleSeat}
            />
          </section>

          <BookingSummary
            tiers={snapshot.tiers}
            selectedSeats={selectedSeats}
            onClear={() => setSelectedIds([])}
          />
        </div>
      )}
    </div>
  )
}
