import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { CheckCircle2 } from 'lucide-react'

import { ApiError, toErrorMessage } from '@/api/errors'
import { Button } from '@/components/Button'
import { ErrorState } from '@/components/ErrorState'
import { LoadingState } from '@/components/LoadingState'
import { PageHeader } from '@/components/PageHeader'
import { removeSeatFromBooking } from '@/features/bookings/api'
import {
  useAddBookingSeat,
  useBooking,
  useCreateBooking,
  usePayBooking,
  useRemoveBookingSeat,
} from '@/features/bookings/hooks'
import {
  clearActiveBooking as clearStoredActiveBooking,
  forgetBookingId,
  loadActiveBooking,
  rememberBookingId,
  saveActiveBooking,
} from '@/features/bookings/storage'
import { useApiError } from '@/hooks/useApiError'
import { useNow } from '@/hooks/useNow'
import { env } from '@/config/env'
import { isDemoPaymentFailure } from '@/lib/demoPayment'
import { formatRemaining, formatUsd } from '@/lib/format'
import { getUserId, newIdempotencyKey } from '@/lib/user'

import { BookingSummary } from '../components/BookingSummary'
import { SeatMap } from '../components/SeatMap'
import { useEventSeats } from '../hooks'
import { seatSelectionKeys } from '../keys'

import type { Booking } from '@/types'

const SEAT_POLL_INTERVAL_MS = 15_000
const BOOKING_POLL_TICK_MS = 1_000

export function SeatSelectionPage({ embedded = false }: { embedded?: boolean } = {}) {
  const { eventId } = useParams()
  const queryClient = useQueryClient()
  const seatsQuery = useEventSeats(eventId, { refetchInterval: SEAT_POLL_INTERVAL_MS })
  const errorMessage = useApiError(seatsQuery.error)

  // Restore-on-load: an active hold saved for this event, if any.
  const [activeBookingId, setActiveBookingId] = useState<string | null>(() => {
    if (!eventId) return null
    const saved = loadActiveBooking()
    return saved && saved.eventId === eventId ? saved.bookingId : null
  })
  // Latest tap/pay response this session; authoritative until the booking
  // query (kept in sync via the mutation hooks' cache writes) catches up.
  const [sessionBooking, setSessionBooking] = useState<{
    booking: Booking
    receivedAt: number
  } | null>(null)
  const [pendingSeatId, setPendingSeatId] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [paidBooking, setPaidBooking] = useState<Booking | null>(null)
  // Idempotency key for the in-flight create tap: reused only to retry the
  // same tap, replaced for a different seat or after success.
  const pendingCreateRef = useRef<{ seatId: string; key: string } | null>(null)
  // Latest active hold for leave-release handlers (unmount/pagehide read
  // refs so they always see fresh state without re-subscribing).
  const activeBookingRef = useRef<Booking | null>(null)
  const mountedRef = useRef(false)
  const releasingRef = useRef(false)

  const bookingQuery = useBooking(activeBookingId ?? undefined)
  const createBooking = useCreateBooking()
  const addBookingSeat = useAddBookingSeat()
  const removeBookingSeat = useRemoveBookingSeat()
  const payBooking = usePayBooking()

  const clearActiveBooking = useCallback((bookingIdToForget?: string) => {
    setSessionBooking(null)
    setActiveBookingId(null)
    setPendingSeatId(null)
    clearStoredActiveBooking()
    if (bookingIdToForget) forgetBookingId(bookingIdToForget)
  }, [])

  const queriedBooking =
    bookingQuery.data && bookingQuery.data.id === activeBookingId ? bookingQuery.data : null
  const sessionPendingBooking =
    sessionBooking &&
    sessionBooking.booking.id === activeBookingId &&
    sessionBooking.booking.status === 'PENDING_PAYMENT'
      ? sessionBooking.booking
      : null
  // Whichever source updated most recently wins (tap response vs poll).
  const rawBooking =
    queriedBooking?.status === 'PENDING_PAYMENT' && sessionPendingBooking
      ? bookingQuery.dataUpdatedAt >= (sessionBooking?.receivedAt ?? 0)
        ? queriedBooking
        : sessionPendingBooking
      : queriedBooking?.status === 'PENDING_PAYMENT'
        ? queriedBooking
        : sessionPendingBooking

  // A restored/polled booking that 404s or has settled is no longer a hold.
  const bookingQueryError = bookingQuery.error
  const queriedMissing =
    Boolean(activeBookingId) &&
    bookingQueryError instanceof ApiError &&
    bookingQueryError.status === 404
  const queriedSettled = queriedBooking && queriedBooking.status !== 'PENDING_PAYMENT'
  const restoreInactive = Boolean(activeBookingId && (queriedMissing || queriedSettled))

  const expiresAtMs = rawBooking ? Date.parse(rawBooking.expires_at) : Number.NaN
  const now = useNow(BOOKING_POLL_TICK_MS, Boolean(rawBooking))
  const holdExpiredLocal = Boolean(rawBooking && !Number.isNaN(expiresAtMs) && expiresAtMs <= now)
  const activeBooking = restoreInactive || holdExpiredLocal ? null : rawBooking

  useEffect(() => {
    activeBookingRef.current = activeBooking
  })

  const mySeatIds = useMemo(
    () => new Set((activeBooking?.seats ?? []).map((seat) => seat.seat_id)),
    [activeBooking],
  )

  const remainingMs = Number.isNaN(expiresAtMs) ? 0 : expiresAtMs - now
  const countdown = activeBooking ? formatRemaining(remainingMs) : null
  const isRestoring = Boolean(activeBookingId && bookingQuery.isPending && !sessionBooking)

  const derivedNotice = queriedMissing
    ? 'Your previous hold is no longer active.'
    : queriedSettled
      ? queriedBooking.status === 'CONFIRMED'
        ? 'That booking is already confirmed.'
        : 'That booking is no longer active — its seats were released.'
      : holdExpiredLocal
        ? 'Your hold expired and the seats were released.'
        : null
  const displayNotice = notice ?? derivedNotice

  const refetchSeats = useCallback(() => {
    void seatsQuery.refetch()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refetch identity is stable enough; seatsQuery object changes per render
  }, [seatsQuery.refetch])

  /** Booking state from an API response replaces local state wholesale. */
  const applyBookingResponse = useCallback(
    (result: Booking) => {
      if (result.seats.length === 0) {
        // Last seat removed: booking row deleted server-side.
        pendingCreateRef.current = null
        clearActiveBooking(result.id)
        return
      }
      setSessionBooking({ booking: result, receivedAt: Date.now() })
      setActiveBookingId(result.id)
      saveActiveBooking(result.event_id, result.id)
      rememberBookingId(result.id)
    },
    [clearActiveBooking],
  )

  const handleRequestError = useCallback(
    (error: unknown) => {
      const message = toErrorMessage(error)
      setNotice(message)
      if (error instanceof ApiError && /expired/i.test(message)) {
        clearActiveBooking()
        setNotice('Your hold expired and the seats were released.')
      }
      refetchSeats()
    },
    [clearActiveBooking, refetchSeats],
  )

  useEffect(() => {
    if (!eventId) return
    try {
      window.scrollTo(0, 0)
    } catch {
      // Scrolling is a nicety; ignore environments without it (tests).
    }
    void queryClient.invalidateQueries({ queryKey: seatSelectionKeys.seats(eventId) })
  }, [eventId, queryClient])

  const inactiveBookingId = restoreInactive ? activeBookingId : null
  const expiredBookingId = holdExpiredLocal && !restoreInactive ? (rawBooking?.id ?? null) : null
  useEffect(() => {
    if (!inactiveBookingId && !expiredBookingId) return
    clearStoredActiveBooking()
    refetchSeats()
  }, [inactiveBookingId, expiredBookingId, refetchSeats])

  const releaseBookingOnLeave = useCallback(
    async (booking: Booking) => {
      if (releasingRef.current) return
      releasingRef.current = true
      try {
        for (const seat of booking.seats) {
          await removeSeatFromBooking(booking.id, seat.seat_id)
        }
      } catch {
        // Best effort only — the server expiry worker releases the hold.
      } finally {
        void queryClient.invalidateQueries({
          queryKey: seatSelectionKeys.seats(booking.event_id),
        })
      }
    },
    [queryClient],
  )

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      const booking = activeBookingRef.current
      if (!booking) return
      queueMicrotask(() => {
        if (!mountedRef.current) void releaseBookingOnLeave(booking)
      })
    }
  }, [releaseBookingOnLeave])

  // Tab close / browser quit / reload: `pagehide` fires as the document
  // unloads. Parallel keepalive DELETEs (custom X-User-ID header) are the
  // best available effort — sendBeacon cannot send DELETE.
  useEffect(() => {
    const onPageHide = () => {
      const booking = activeBookingRef.current
      if (!booking || releasingRef.current) return
      releasingRef.current = true
      const headers = { 'X-User-ID': getUserId() }
      void Promise.allSettled(
        booking.seats.map((seat) =>
          fetch(`${env.apiBaseUrl}/bookings/${booking.id}/seats/${seat.seat_id}`, {
            method: 'DELETE',
            headers,
            keepalive: true,
          }),
        ),
      )
    }
    window.addEventListener('pagehide', onPageHide)
    return () => window.removeEventListener('pagehide', onPageHide)
  }, [])

  const handleToggleSeat = (seatId: string) => {
    if (!eventId || pendingSeatId || isRestoring) return
    setNotice(null)
    setPaidBooking(null)

    if (activeBooking && mySeatIds.has(seatId)) {
      setPendingSeatId(seatId)
      removeBookingSeat.mutate(
        { bookingId: activeBooking.id, seatId },
        {
          onSuccess: applyBookingResponse,
          onError: handleRequestError,
          onSettled: () => setPendingSeatId(null),
        },
      )
      return
    }

    if (activeBooking) {
      setPendingSeatId(seatId)
      addBookingSeat.mutate(
        { bookingId: activeBooking.id, seatId },
        {
          onSuccess: applyBookingResponse,
          onError: handleRequestError,
          onSettled: () => setPendingSeatId(null),
        },
      )
      return
    }

    if (pendingCreateRef.current?.seatId !== seatId) {
      pendingCreateRef.current = { seatId, key: newIdempotencyKey() }
    }
    setPendingSeatId(seatId)
    createBooking.mutate(
      { eventId, seatIds: [seatId], idempotencyKey: pendingCreateRef.current.key },
      {
        onSuccess: (booking) => {
          pendingCreateRef.current = null
          applyBookingResponse(booking)
        },
        onError: handleRequestError,
        onSettled: () => setPendingSeatId(null),
      },
    )
  }

  const handlePay = (cardLastFour: string) => {
    const booking = activeBooking
    if (!booking || booking.seats.length === 0 || payBooking.isPending) return
    // Only 4242 succeeds. Any other 4-digit code is a simulated decline handled
    // without a backend call, so the hold (and its countdown) stays live for a retry.
    if (isDemoPaymentFailure(cardLastFour)) {
      setNotice(
        'Payment failed — this demo code was declined. Only 4242 succeeds. Your seats are still held; try again before your hold expires.',
      )
      return
    }
    setNotice(null)
    payBooking.mutate(
      { bookingId: booking.id, cardLastFour },
      {
        onSuccess: (result) => {
          if (result.status === 'CONFIRMED') {
            setPaidBooking(result)
            clearActiveBooking()
          } else if (result.status === 'FAILED') {
            clearActiveBooking()
            setNotice(
              'Payment failed — your card was declined and the seats were released. Pick your seats again.',
            )
          } else {
            applyBookingResponse(result)
          }
          refetchSeats()
        },
        onError: handleRequestError,
      },
    )
  }

  /**
   * Explicit release: deletes every held seat one by one (the last delete
   * removes the booking server-side) instead of waiting for expiry.
   * Sequential deletes keep each response's booking state authoritative.
   */
  const handleReleaseSeats = async () => {
    const booking = activeBooking
    if (!booking || booking.seats.length === 0 || removeBookingSeat.isPending) return
    setNotice(null)
    releasingRef.current = true
    try {
      let result = booking
      for (const seat of booking.seats) {
        setPendingSeatId(seat.seat_id)
        result = await removeBookingSeat.mutateAsync({
          bookingId: booking.id,
          seatId: seat.seat_id,
        })
      }
      applyBookingResponse(result)
      setNotice('Your seats were released.')
    } catch (error) {
      handleRequestError(error)
    } finally {
      releasingRef.current = false
      setPendingSeatId(null)
      refetchSeats()
    }
  }

  if (!eventId) {
    return <ErrorState message="No event selected." title="Missing event" />
  }

  const snapshot = seatsQuery.data
  const paidTransactionReference = paidBooking?.payments[0]?.transaction_reference
  const seatDescription =
    'Tap an available seat to hold it for 6 minutes; tap again to release it. Tap more seats to add them to the same hold. Availability refreshes every 15 seconds.'

  return (
    <div>
      {embedded ? (
        <div className="mb-5">
          <h2 id="select-seats-heading" className="text-lg font-semibold text-white">
            Select seats
          </h2>
          <p className="mt-1 text-sm text-slate-400">{seatDescription}</p>
        </div>
      ) : (
        <PageHeader title="Select seats" description={seatDescription} />
      )}

      {seatsQuery.isPending && <LoadingState message="Loading seats…" />}

      {seatsQuery.isError && errorMessage && (
        <ErrorState
          message={errorMessage}
          onRetry={() => {
            void seatsQuery.refetch()
          }}
        />
      )}

      {displayNotice && (
        <p
          role="alert"
          className="mb-6 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
        >
          {displayNotice}
        </p>
      )}

      {snapshot && (
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <SeatMap
              tiers={snapshot.tiers}
              seats={snapshot.seats}
              selectedIds={[...mySeatIds]}
              pendingSeatId={pendingSeatId}
              onToggle={handleToggleSeat}
            />
          </section>

          {paidBooking ? (
            <aside className="h-fit rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 lg:sticky lg:top-20">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-emerald-200">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                Booking confirmed
              </h2>
              <dl className="mt-3 space-y-2 text-sm text-emerald-100/90">
                <div className="flex justify-between gap-3">
                  <dt className="text-emerald-200/70">Reference</dt>
                  <dd className="font-medium">{paidBooking.booking_reference}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-emerald-200/70">Seats</dt>
                  <dd className="font-medium">
                    {paidBooking.seats.map((seat) => seat.label).join(', ')}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-emerald-200/70">Total</dt>
                  <dd className="font-medium">{formatUsd(paidBooking.total_amount_dollar)}</dd>
                </div>
                {paidTransactionReference && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-emerald-200/70">Transaction</dt>
                    <dd className="font-medium">{paidTransactionReference}</dd>
                  </div>
                )}
              </dl>
              <Button
                variant="secondary"
                className="mt-4 w-full"
                onClick={() => setPaidBooking(null)}
              >
                Done
              </Button>
            </aside>
          ) : (
            <BookingSummary
              key={activeBooking?.id ?? 'none'}
              booking={activeBooking}
              countdown={countdown}
              onPay={handlePay}
              isPaying={payBooking.isPending}
              onRelease={() => void handleReleaseSeats()}
              isReleasing={removeBookingSeat.isPending}
            />
          )}
        </div>
      )}
    </div>
  )
}
