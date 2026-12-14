import { api } from '@/api/client'
import { unwrap } from '@/api/request'
import { getUserId } from '@/lib/user'

import type { Booking } from '@/types'

export interface CreateBookingInput {
  eventId: string
  seatIds: string[]
  /** Fresh UUID per create tap; reused only when retrying that same tap. */
  idempotencyKey: string
}

/**
 * Creates a `PENDING_PAYMENT` booking holding the seats for 6 minutes.
 * Replaying the same Idempotency-Key for the same user returns the
 * original booking instead of creating a second hold.
 */
export async function createBooking(input: CreateBookingInput): Promise<Booking> {
  const { data, response } = await api.POST('/bookings', {
    params: {
      header: {
        'X-User-ID': getUserId(),
        'Idempotency-Key': input.idempotencyKey,
      },
    },
    body: {
      event_id: input.eventId,
      seat_ids: input.seatIds,
    },
  })
  return unwrap<Booking>({ data, response })
}

export async function fetchBooking(bookingId: string): Promise<Booking> {
  const { data, response } = await api.GET('/bookings/{id}', {
    params: {
      path: { id: bookingId },
      header: { 'X-User-ID': getUserId() },
    },
  })
  return unwrap<Booking>({ data, response })
}

/**
 * Taps one more seat into the caller's `PENDING_PAYMENT` booking (must own
 * it via `X-User-ID`), sharing its original `expires_at`. Selecting a seat
 * already in the booking returns it unchanged; settled/expired → 409.
 */
export async function addSeatToBooking(bookingId: string, seatId: string): Promise<Booking> {
  const { data, response } = await api.POST('/bookings/{id}/seats', {
    params: {
      path: { id: bookingId },
      header: { 'X-User-ID': getUserId() },
    },
    body: { seat_id: seatId },
  })
  return unwrap<Booking>({ data, response })
}

/**
 * Un-taps one seat from the booking. Removing the last seat deletes the
 * booking row server-side — the envelope then returns empty `seats` and
 * the caller must discard the booking id.
 */
export async function removeSeatFromBooking(bookingId: string, seatId: string): Promise<Booking> {
  const { data, response } = await api.DELETE('/bookings/{id}/seats/{seatId}', {
    params: {
      path: { id: bookingId, seatId },
      header: { 'X-User-ID': getUserId() },
    },
  })
  return unwrap<Booking>({ data, response })
}

/**
 * Simulated gateway (backend decides the outcome of submitted codes):
 * `card_last_four` `"0000"` declines (booking `FAILED`, seats released); any
 * other value succeeds (booking `CONFIRMED`, seats `SOLD`). Both outcomes
 * return 200 with the updated booking; paying a settled/expired booking is a
 * 409. The demo UI only submits the success code `4242` here — every other
 * 4-digit code is intercepted locally as a simulated decline, so a failed
 * demo attempt keeps the hold for a retry.
 */
export async function payBooking(bookingId: string, cardLastFour: string): Promise<Booking> {
  const { data, response } = await api.POST('/bookings/{id}/pay', {
    params: {
      path: { id: bookingId },
      header: { 'X-User-ID': getUserId() },
    },
    body: { card_last_four: cardLastFour },
  })
  return unwrap<Booking>({ data, response })
}
