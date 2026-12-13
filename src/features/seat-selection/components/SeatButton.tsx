import { cn } from '@/lib/cn'

import type { Seat, SeatStatus } from '@/types'

const statusStyles: Record<SeatStatus, string> = {
  AVAILABLE:
    'border-slate-600 bg-slate-800 text-slate-300 hover:border-cyan-400 hover:bg-slate-700',
  RESERVED: 'border-amber-500/50 bg-amber-500/15 text-amber-300',
  SOLD: 'border-rose-500/50 bg-rose-500/15 text-rose-300',
  UNAVAILABLE: 'border-slate-800 bg-slate-900 text-slate-600',
}

const reservedByYouStyles =
  'border-amber-300 bg-amber-400 font-semibold text-slate-950 ring-2 ring-amber-400/50 shadow-[0_0_12px_rgba(251,191,36,0.45)]'

interface SeatButtonProps {
  seat: Seat
  tierDisplayName?: string
  selected: boolean
  disabled?: boolean
  onToggle: (seatId: string) => void
}

export function SeatButton({
  seat,
  tierDisplayName,
  selected,
  disabled,
  onToggle,
}: SeatButtonProps) {
  const interactive = !disabled && (selected || seat.status === 'AVAILABLE')
  const accessibleLabel = [
    `Seat ${seat.label}`,
    tierDisplayName,
    selected ? 'reserved by you' : seat.status.toLowerCase(),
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
      aria-busy={disabled || undefined}
      title={accessibleLabel}
      className={cn(
        'h-9 min-w-0 rounded-md border px-0.5 text-[11px] font-medium transition',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60',
        interactive ? 'cursor-pointer' : 'cursor-not-allowed',
        disabled && 'opacity-60',
        selected ? reservedByYouStyles : statusStyles[seat.status],
      )}
    >
      {seat.seat_number}
    </button>
  )
}
