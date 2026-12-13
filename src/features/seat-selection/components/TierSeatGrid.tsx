import { cn } from '@/lib/cn'
import { formatUsd } from '@/lib/format'

import type { EventTierDetail, Seat } from '@/types'

import { SeatButton } from './SeatButton'

interface TierSeatGridProps {
  tier: EventTierDetail
  seats: Seat[]
  selectedIds: ReadonlySet<string>
  /** Seat whose tap request is in flight (rendered disabled). */
  pendingSeatId?: string | null
  onToggle: (seatId: string) => void
  className?: string
}

/**
 * One ticket tier rendered as its own seat grid.
 * Seats arrive pre-grouped (see `groupSeatsByTier`); this component owns
 * the tier header (price + availability) and the responsive grid layout.
 */
export function TierSeatGrid({
  tier,
  seats,
  selectedIds,
  pendingSeatId,
  onToggle,
  className,
}: TierSeatGridProps) {
  const { available, total } = tier.availability
  const soldOut = total > 0 && available === 0

  return (
    <section aria-label={`${tier.display_name} seats`} className={className}>
      <div className="mb-2 flex items-center justify-between gap-3 text-sm">
        <h3 className="font-semibold text-slate-200">
          {tier.display_name}
          <span className="ml-2 font-normal text-slate-500">{formatUsd(tier.price_dollar)}</span>
        </h3>
        <span className={cn('text-xs', soldOut ? 'font-medium text-rose-400' : 'text-slate-500')}>
          {total === 0 ? 'No seats' : soldOut ? 'Sold out' : `${available}/${total} available`}
        </span>
      </div>

      {seats.length === 0 ? (
        <p className="text-sm text-slate-500">No seats in this tier.</p>
      ) : (
        <div className="grid grid-cols-6 gap-1.5 min-[480px]:grid-cols-8 sm:grid-cols-10">
          {seats.map((seat) => (
            <SeatButton
              key={seat.id}
              seat={seat}
              tierDisplayName={tier.display_name}
              selected={selectedIds.has(seat.id)}
              disabled={seat.id === pendingSeatId}
              onToggle={onToggle}
            />
          ))}
        </div>
      )}
    </section>
  )
}
