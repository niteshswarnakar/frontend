import { Button } from '@/components/Button'
import { formatUsd } from '@/lib/format'

import type { EventTierDetail, Seat } from '@/types'

interface BookingSummaryProps {
  tiers: EventTierDetail[]
  selectedSeats: Seat[]
  onClear: () => void
}

export function BookingSummary({ tiers, selectedSeats, onClear }: BookingSummaryProps) {
  const priceOf = (seat: Seat) => tiers.find((tier) => tier.name === seat.tier)?.price_dollar ?? 0
  const total = selectedSeats.reduce((sum, seat) => sum + priceOf(seat), 0)

  return (
    <aside className="h-fit rounded-2xl border border-slate-700/60 bg-slate-950/60 p-5 backdrop-blur lg:sticky lg:top-20">
      <h2 className="text-lg font-semibold text-white">Your seats</h2>

      {selectedSeats.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">
          Nothing selected yet. Pick any available seat.
        </p>
      ) : (
        <>
          <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1">
            {selectedSeats.map((seat) => (
              <li
                key={seat.id}
                className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 text-sm"
              >
                <span className="font-medium text-slate-200">{seat.label}</span>
                <span className="text-slate-400">{formatUsd(priceOf(seat))}</span>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3">
            <span className="text-sm text-slate-400">{selectedSeats.length} seat(s)</span>
            <span className="text-xl font-bold text-white">{formatUsd(total)}</span>
          </div>

          <Button className="mt-4 w-full" disabled title="Booking API coming soon">
            Checkout — coming soon
          </Button>
          <Button variant="ghost" className="mt-2 w-full" onClick={onClear}>
            Clear selection
          </Button>
        </>
      )}
    </aside>
  )
}
