import { Clock, CreditCard } from 'lucide-react'

import { Button } from '@/components/Button'
import { cn } from '@/lib/cn'
import { formatUsd } from '@/lib/format'

import type { Booking } from '@/types'

interface BookingSummaryProps {
  /** Active `PENDING_PAYMENT` booking from the API (source of truth), or null. */
  booking: Booking | null
  /** Remaining hold time formatted as `mm:ss`, shown while a hold is live. */
  countdown: string | null
  onPay: (cardLastFour: string) => void
  isPaying: boolean
  /** Releases every held seat now (instead of waiting for the hold to expire). */
  onRelease: () => void
  isReleasing: boolean
}

export function BookingSummary({
  booking,
  countdown,
  onPay,
  isPaying,
  onRelease,
  isReleasing,
}: BookingSummaryProps) {
  const seats = booking?.seats ?? []
  const total = booking?.total_amount_dollar ?? 0
  const canPay = seats.length > 0

  return (
    <aside className="flex max-h-[calc(100vh-6rem)] flex-col rounded-2xl border border-slate-700/60 bg-slate-950/60 p-5 backdrop-blur lg:sticky lg:top-20">
      <h2 className="text-lg font-semibold text-white">Your seats</h2>

      {seats.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">
          Tap an available seat to hold it for 6 minutes.
        </p>
      ) : (
        <>
          {/* Pinned at the top of the panel (next to the grid): total,
              countdown and the pay controls never move as seats are
              tapped — only the seat list below scrolls. */}
          <div className="mt-3 flex items-center justify-between">
            <span className="text-sm text-slate-400">{seats.length} seat(s)</span>
            <span className="text-xl font-bold text-white">{formatUsd(total)}</span>
          </div>

          {countdown && (
            <p
              className={cn(
                'mt-2 flex items-center gap-1.5 text-sm',
                countdown === '0:00' ? 'font-medium text-rose-300' : 'text-amber-300',
              )}
            >
              <Clock className="h-4 w-4" aria-hidden="true" />
              Hold expires in {countdown}
            </p>
          )}

          <div className="mt-4 flex flex-col gap-3">
            <Button
              className="w-full"
              loading={isPaying}
              disabled={!canPay || isReleasing}
              onClick={() => onPay('4242')}
            >
              <CreditCard className="h-4 w-4" aria-hidden="true" />
              {isPaying ? 'Processing…' : `Pay ${formatUsd(total)}`}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="w-full"
              loading={isReleasing}
              disabled={isPaying}
              onClick={onRelease}
            >
              {isReleasing ? 'Releasing…' : 'Release seats'}
            </Button>
            <p className="text-center text-xs text-slate-500">
              Simulated payment — no card details required.
            </p>
          </div>

          <ul className="mt-4 min-h-0 flex-1 space-y-2 overflow-y-auto border-t border-slate-800 pt-3 pr-1">
            {seats.map((seat) => (
              <li
                key={seat.seat_id}
                className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 text-sm"
              >
                <span className="font-medium text-slate-200">{seat.label}</span>
                <span className="text-slate-400">{formatUsd(seat.price_dollar)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </aside>
  )
}
