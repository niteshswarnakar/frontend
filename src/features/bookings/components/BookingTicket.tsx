import { CalendarDays, Download, MapPin } from 'lucide-react'

import { Button } from '@/components/Button'
import { formatDateTime, formatUsd } from '@/lib/format'

import { barcodeBarWidths, tierDisplayName } from '../lib/ticket'
import { BookingStatusBadge } from './BookingStatusBadge'

import type { Booking, EventDetail } from '@/types'

interface BookingTicketProps {
  booking: Booking
  event?: EventDetail | null
  onDownload?: () => void
}

export function BookingTicket({ booking, event, onDownload }: BookingTicketProps) {
  const payment = booking.payments[0]
  const bars = barcodeBarWidths(booking.booking_reference)

  return (
    <div>
      <article
        aria-label="Booking ticket"
        className="overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-[0_18px_50px_-20px_rgba(79,70,229,0.45)]"
      >
        <div className="flex flex-col sm:flex-row">
          <div className="min-w-0 flex-1 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold tracking-[0.25em] text-indigo-300 uppercase">
                Ticket
              </span>
              <BookingStatusBadge status={booking.status} />
            </div>

            <h3 className="mt-2 truncate text-2xl font-bold text-white">
              {event?.name ?? 'Your event'}
            </h3>

            <div className="mt-2 flex flex-col gap-1 text-sm text-slate-400">
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                {event?.venue ?? 'Venue to be confirmed'}
              </p>
              <p className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                {event ? (
                  <time dateTime={event.starts_at}>{formatDateTime(event.starts_at)}</time>
                ) : (
                  'Date to be confirmed'
                )}
              </p>
            </div>

            <ul className="mt-5 space-y-2">
              {booking.seats.map((seat) => (
                <li
                  key={seat.seat_id}
                  className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm"
                >
                  <span className="font-medium text-slate-200">
                    {seat.label}
                    <span className="ml-2 text-slate-500">{tierDisplayName(seat.tier)}</span>
                  </span>
                  <span className="text-slate-400">{formatUsd(seat.price_dollar)}</span>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3 text-sm text-slate-400">
              <span>
                {booking.seats.length} seat(s)
                {payment?.transaction_reference && (
                  <span className="ml-3">Txn {payment.transaction_reference}</span>
                )}
              </span>
              <span className="text-base font-bold text-white">
                {formatUsd(booking.total_amount_dollar)}
              </span>
            </div>
          </div>

          <div className="relative flex shrink-0 flex-col items-center justify-center gap-3 border-t border-dashed border-slate-600 p-5 text-center sm:w-56 sm:border-t-0 sm:border-l">
            <span
              aria-hidden="true"
              className="absolute -top-3 -left-3 hidden h-6 w-6 rounded-full bg-slate-950 ring-1 ring-slate-700 sm:block"
            />
            <span
              aria-hidden="true"
              className="absolute -bottom-3 -left-3 hidden h-6 w-6 rounded-full bg-slate-950 ring-1 ring-slate-700 sm:block"
            />
            <div className="flex h-14 items-stretch gap-[2px]" aria-hidden="true">
              {bars.map((width, index) => (
                <span key={index} className="bg-slate-100" style={{ width: `${width * 2}px` }} />
              ))}
            </div>
            <p className="text-xs font-medium tracking-[0.3em] text-slate-300">
              {booking.booking_reference}
            </p>
            <p className="text-xl font-bold text-white">{formatUsd(booking.total_amount_dollar)}</p>
            <p className="text-xs text-slate-500">Present this reference at entry</p>
          </div>
        </div>
      </article>

      {onDownload && (
        <div className="mt-4 flex justify-end">
          <Button onClick={onDownload}>
            <Download className="h-4 w-4" aria-hidden="true" />
            Download ticket (PDF)
          </Button>
        </div>
      )}
    </div>
  )
}
