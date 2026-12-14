import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Clock, CreditCard, XCircle } from 'lucide-react'

import { Badge } from '@/components/Badge'
import { Button } from '@/components/Button'
import { DemoPaymentCodeInput } from '@/components/DemoPaymentCodeInput'
import { ErrorState } from '@/components/ErrorState'
import { LoadingState } from '@/components/LoadingState'
import { PageHeader } from '@/components/PageHeader'
import { useApiError } from '@/hooks/useApiError'
import { useEvent } from '@/features/events/hooks'
import { cn } from '@/lib/cn'
import { isDemoPaymentFailure, validateDemoPaymentCode } from '@/lib/demoPayment'
import { formatDateTime, formatRemaining, formatUsd } from '@/lib/format'
import { paths } from '@/routes/paths'

import { BookingStatusBadge } from '../components/BookingStatusBadge'
import { BookingTicket } from '../components/BookingTicket'
import { useBooking, usePayBooking } from '../hooks'

import type { Booking, PaymentStatus } from '@/types'

const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  INITIATED: 'Initiated',
  SUCCEEDED: 'Succeeded',
  FAILED: 'Failed',
}

function useNow(intervalMs: number, enabled: boolean): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!enabled) return
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs)
    return () => window.clearInterval(timer)
  }, [intervalMs, enabled])

  return now
}

function PaymentHistory({ booking }: { booking: Booking }) {
  if (booking.payments.length === 0) return null

  return (
    <section aria-labelledby="payments-heading" className="mt-8">
      <h2 id="payments-heading" className="mb-3 text-lg font-semibold text-white">
        Payment attempts
      </h2>
      <ul className="space-y-2">
        {booking.payments.map((payment) => (
          <li
            key={payment.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/60 px-4 py-3 text-sm"
          >
            <span className="flex items-center gap-2">
              <Badge
                tone={
                  payment.status === 'SUCCEEDED'
                    ? 'success'
                    : payment.status === 'FAILED'
                      ? 'danger'
                      : 'neutral'
                }
              >
                {PAYMENT_STATUS_LABELS[payment.status]}
              </Badge>
              {payment.transaction_reference && (
                <span className="text-slate-400">{payment.transaction_reference}</span>
              )}
            </span>
            <span className="font-medium text-slate-200">{formatUsd(payment.amount_dollar)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function BookingDetailPage() {
  const { bookingId } = useParams()
  const bookingQuery = useBooking(bookingId)
  const eventQuery = useEvent(bookingQuery.data?.event_id)
  const payMutation = usePayBooking()
  const errorMessage = useApiError(bookingQuery.error)
  const payErrorMessage = useApiError(payMutation.error)

  const [paymentCode, setPaymentCode] = useState('')
  const [cardError, setCardError] = useState<string | null>(null)
  const [demoPaymentFailed, setDemoPaymentFailed] = useState(false)

  const booking = bookingQuery.data
  const isPendingPayment = booking?.status === 'PENDING_PAYMENT'
  const now = useNow(1_000, Boolean(isPendingPayment))
  const expiresAtMs = booking ? Date.parse(booking.expires_at) : Number.NaN
  const remainingMs = Number.isNaN(expiresAtMs) ? 0 : expiresAtMs - now
  const holdExpired = Boolean(isPendingPayment && !Number.isNaN(expiresAtMs) && remainingMs <= 0)

  if (!bookingId) {
    return <ErrorState title="Missing booking" message="No booking selected." />
  }

  const handlePay = (event: React.FormEvent) => {
    event.preventDefault()
    if (payMutation.isPending) return
    const error = validateDemoPaymentCode(paymentCode)
    if (error) {
      setCardError(error)
      return
    }
    // Only 4242 succeeds. Any other 4-digit code is a simulated decline handled
    // without a backend call, so the hold (and its countdown) stays live for a retry.
    if (isDemoPaymentFailure(paymentCode)) {
      setCardError(null)
      setDemoPaymentFailed(true)
      setPaymentCode('')
      return
    }
    setCardError(null)
    setDemoPaymentFailed(false)
    payMutation.mutate(
      { bookingId, cardLastFour: paymentCode },
      {
        onSuccess: () => {
          setPaymentCode('')
        },
      },
    )
  }

  return (
    <div>
      <Link
        to={paths.bookings}
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        All bookings
      </Link>

      {bookingQuery.isPending && <LoadingState message="Loading booking…" />}

      {bookingQuery.isError && errorMessage && (
        <ErrorState
          message={errorMessage}
          onRetry={() => {
            void bookingQuery.refetch()
          }}
        />
      )}

      {booking && (
        <>
          <PageHeader
            title={`Booking ${booking.booking_reference}`}
            description="Seats are held for 6 minutes while you pay. Payment is simulated — no real charge."
            actions={<BookingStatusBadge status={booking.status} />}
          />

          {booking.status === 'CONFIRMED' && (
            <div
              role="status"
              className="mb-6 flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
            >
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <p>Payment confirmed — your seats are sold and locked in. See you at the show!</p>
            </div>
          )}

          {booking.status === 'PENDING_PAYMENT' && (
            <div
              role="status"
              className={cn(
                'mb-6 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm',
                holdExpired
                  ? 'border-rose-500/30 bg-rose-500/10 text-rose-200'
                  : remainingMs < 60_000
                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                    : 'border-slate-700 bg-slate-900/60 text-slate-300',
              )}
            >
              <Clock className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <p>
                {holdExpired
                  ? 'This hold has expired — the seats are being released. Please pick your seats again.'
                  : `Seats held for ${formatRemaining(remainingMs)} — pay before ${formatDateTime(booking.expires_at)} or the hold expires and the seats are released.`}
              </p>
            </div>
          )}

          {booking.status === 'FAILED' && (
            <div
              role="alert"
              className="mb-6 flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
            >
              <XCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <p>
                Payment was declined and the seats were released.{' '}
                <Link
                  to={paths.seatSelection(booking.event_id)}
                  className="underline hover:text-white"
                >
                  Pick seats again
                </Link>{' '}
                and try another card.
              </p>
            </div>
          )}

          {booking.status === 'CONFIRMED' ? (
            <section aria-labelledby="ticket-heading">
              <h2 id="ticket-heading" className="mb-3 text-lg font-semibold text-white">
                Your ticket
              </h2>
              <BookingTicket
                booking={booking}
                event={eventQuery.data ?? null}
                onDownload={() => {
                  // Lazy-load jsPDF so it stays out of the main bundle.
                  void import('../lib/ticketPdf').then(({ generateTicketPdf }) =>
                    generateTicketPdf(booking, eventQuery.data ?? null),
                  )
                }}
              />
            </section>
          ) : (
            <section aria-labelledby="booking-seats-heading">
              <h2 id="booking-seats-heading" className="mb-3 text-lg font-semibold text-white">
                Your seats
              </h2>
              <ul className="space-y-2">
                {booking.seats.map((seat) => (
                  <li
                    key={seat.seat_id}
                    className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 px-4 py-3 text-sm"
                  >
                    <span className="font-medium text-slate-200">
                      {seat.label}
                      <span className="ml-2 text-slate-500">{seat.tier.toUpperCase()}</span>
                    </span>
                    <span className="text-slate-400">{formatUsd(seat.price_dollar)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3">
                <span className="text-sm text-slate-400">{booking.seats.length} seat(s)</span>
                <span className="text-xl font-bold text-white">
                  {formatUsd(booking.total_amount_dollar)}
                </span>
              </div>
            </section>
          )}

          <PaymentHistory booking={booking} />

          {isPendingPayment && (
            <section
              aria-labelledby="pay-heading"
              className="mt-8 rounded-2xl border border-slate-700/60 bg-slate-950/60 p-5"
            >
              <h2
                id="pay-heading"
                className="flex items-center gap-2 text-lg font-semibold text-white"
              >
                <CreditCard className="h-5 w-5 text-indigo-400" aria-hidden="true" />
                Pay (simulated)
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Enter a demo payment code — no real card details are collected.
              </p>

              {demoPaymentFailed && (
                <p
                  role="alert"
                  className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200"
                >
                  Payment failed — this demo code was declined. Only 4242 succeeds. Your seats are
                  still held; try again before your hold expires.
                </p>
              )}

              {payErrorMessage && (
                <p
                  role="alert"
                  className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200"
                >
                  {payErrorMessage}
                </p>
              )}

              <form
                onSubmit={handlePay}
                className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start"
                noValidate
              >
                <div className="min-w-0 flex-1">
                  <DemoPaymentCodeInput
                    value={paymentCode}
                    onChange={(value) => {
                      setPaymentCode(value)
                      if (cardError) setCardError(null)
                      if (demoPaymentFailed) setDemoPaymentFailed(false)
                    }}
                    error={cardError ?? undefined}
                    disabled={holdExpired || payMutation.isPending}
                  />
                </div>
                <Button
                  type="submit"
                  size="lg"
                  loading={payMutation.isPending}
                  disabled={holdExpired}
                >
                  {payMutation.isPending
                    ? 'Processing…'
                    : `Pay ${formatUsd(booking.total_amount_dollar)}`}
                </Button>
              </form>
            </section>
          )}
        </>
      )}
    </div>
  )
}
