import { useState } from 'react'
import { Clock, CreditCard } from 'lucide-react'

import { Button } from '@/components/Button'
import { Input } from '@/components/Input'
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
}

export function BookingSummary({ booking, countdown, onPay, isPaying }: BookingSummaryProps) {
  const [cardLastFour, setCardLastFour] = useState('')
  const [cardError, setCardError] = useState<string | null>(null)

  const seats = booking?.seats ?? []
  const total = booking?.total_amount_dollar ?? 0
  const canPay = seats.length > 0

  const handlePay = (event: React.FormEvent) => {
    event.preventDefault()
    if (!/^\d{4}$/.test(cardLastFour)) {
      setCardError('Enter exactly 4 digits.')
      return
    }
    setCardError(null)
    onPay(cardLastFour)
  }

  return (
    <aside className="h-fit rounded-2xl border border-slate-700/60 bg-slate-950/60 p-5 backdrop-blur lg:sticky lg:top-20">
      <h2 className="text-lg font-semibold text-white">Your seats</h2>

      {seats.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">
          Tap an available seat to hold it for 6 minutes.
        </p>
      ) : (
        <>
          <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1">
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

          <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3">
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

          <form onSubmit={handlePay} noValidate className="mt-4 flex flex-col gap-3">
            <Input
              label="Card last 4 digits"
              inputMode="numeric"
              autoComplete="cc-number"
              placeholder="4242"
              maxLength={4}
              value={cardLastFour}
              onChange={(event) => {
                setCardLastFour(event.target.value.replace(/\D/g, '').slice(0, 4))
                if (cardError) setCardError(null)
              }}
              error={cardError ?? undefined}
              disabled={isPaying}
            />
            <Button type="submit" className="w-full" loading={isPaying} disabled={!canPay}>
              <CreditCard className="h-4 w-4" aria-hidden="true" />
              {isPaying ? 'Processing…' : `Pay ${formatUsd(total)}`}
            </Button>
            <p className="text-center text-xs text-slate-500">
              Simulated gateway: <code>0000</code> declines, any other 4 digits succeeds.
            </p>
          </form>
        </>
      )}
    </aside>
  )
}
