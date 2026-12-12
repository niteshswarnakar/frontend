import { cn } from '@/lib/cn'

import type { Seat, SeatStatus } from '@/types'

const statusStyles: Record<SeatStatus, string> = {
  AVAILABLE:
    'border-slate-600 bg-slate-800 text-slate-300 hover:border-cyan-400 hover:bg-slate-700',
  RESERVED: 'border-amber-500/50 bg-amber-500/15 text-amber-300',
  SOLD: 'border-rose-500/50 bg-rose-500/15 text-rose-300',
  UNAVAILABLE: 'border-slate-800 bg-slate-900 text-slate-600',
}

interface SeatButtonProps {
  seat: Seat
  /** Human-readable tier name (e.g. "VIP") used in the accessible label. */
  tierDisplayName?: string
  selected: boolean
  onToggle: (seatId: string) => void
}

export function SeatButton({ seat, tierDisplayName, selected, onToggle }: SeatButtonProps) {
  const interactive = seat.status === 'AVAILABLE'
  const statusLabel = seat.status.toLowerCase()
  const accessibleLabel = [
    `Seat ${seat.label}`,
    tierDisplayName,
    statusLabel,
    selected ? 'selected' : undefined,
  ]
    .filter(Boolean)
    .join(', ')

  return (
    <button
      type="button"
      disabled={!interactive}
      onClick={() => onToggle(seat.id)}
      aria-label={accessibleLabel}
      aria-pressed={interactive ? selected : undefined}
      title={accessibleLabel}
      className={cn(
        'h-9 min-w-0 rounded-md border px-0.5 text-[11px] font-medium transition',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60',
        interactive ? 'cursor-pointer' : 'cursor-not-allowed',
        selected
          ? 'border-transparent bg-gradient-to-br from-cyan-400 to-indigo-500 text-slate-950'
          : statusStyles[seat.status],
      )}
    >
      {seat.seat_number}
    </button>
  )
}
