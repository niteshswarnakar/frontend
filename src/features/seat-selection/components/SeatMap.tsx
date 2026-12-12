import { useMemo } from 'react'

import { cn } from '@/lib/cn'

import type { EventTierDetail, Seat } from '@/types'

import { groupSeatsByTier } from '../lib/groupSeatsByTier'
import { SeatLegend } from './SeatLegend'
import { TierSeatGrid } from './TierSeatGrid'

interface SeatMapProps {
  tiers: EventTierDetail[]
  seats: Seat[]
  selectedIds: string[]
  onToggle: (id: string) => void
  className?: string
}

/**
 * Full seat map: one {@link TierSeatGrid} per tier (in tier order), plus legend.
 * Tiers with no seats still render, with an empty-state note.
 */
export function SeatMap({ tiers, seats, selectedIds, onToggle, className }: SeatMapProps) {
  const seatsByTier = useMemo(() => groupSeatsByTier(seats), [seats])
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds])

  return (
    <div className={cn('flex flex-col gap-6', className)}>
      {tiers.map((tier) => (
        <TierSeatGrid
          key={tier.id}
          tier={tier}
          seats={seatsByTier.get(tier.name) ?? []}
          selectedIds={selectedSet}
          onToggle={onToggle}
        />
      ))}

      <SeatLegend />
    </div>
  )
}
