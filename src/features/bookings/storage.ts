const BOOKING_IDS_STORAGE_KEY = 'ticket-booking:booking-ids'

/**
 * Ids of bookings created in this browser. The API has no list endpoint
 * (`GET /bookings` does not exist), so the bookings/payments pages fetch
 * each known id individually via `GET /bookings/{id}`.
 */
export function listLocalBookingIds(): string[] {
  try {
    const raw = window.localStorage.getItem(BOOKING_IDS_STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

export function rememberBookingId(bookingId: string): void {
  try {
    const ids = [bookingId, ...listLocalBookingIds().filter((id) => id !== bookingId)]
    window.localStorage.setItem(BOOKING_IDS_STORAGE_KEY, JSON.stringify(ids))
  } catch {
    // Storage unavailable (e.g. private mode): the booking page still works
    // via its URL; it just won't show up in this browser's bookings list.
  }
}

export function forgetBookingId(bookingId: string): void {
  try {
    const ids = listLocalBookingIds().filter((id) => id !== bookingId)
    window.localStorage.setItem(BOOKING_IDS_STORAGE_KEY, JSON.stringify(ids))
  } catch {
    // Storage unavailable: nothing to clean up.
  }
}

const ACTIVE_BOOKING_STORAGE_KEY = 'ticket-booking:active-booking'

export interface ActiveBookingRef {
  eventId: string
  bookingId: string
}

/**
 * The single in-progress hold for this browser (`{eventId, bookingId}`),
 * restored on seat-page load via `GET /bookings/{id}` if still pending.
 */
export function loadActiveBooking(): ActiveBookingRef | null {
  try {
    const raw = window.localStorage.getItem(ACTIVE_BOOKING_STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'eventId' in parsed &&
      'bookingId' in parsed &&
      typeof (parsed as { eventId: unknown }).eventId === 'string' &&
      typeof (parsed as { bookingId: unknown }).bookingId === 'string'
    ) {
      return parsed as ActiveBookingRef
    }
    return null
  } catch {
    return null
  }
}

export function saveActiveBooking(eventId: string, bookingId: string): void {
  try {
    const ref: ActiveBookingRef = { eventId, bookingId }
    window.localStorage.setItem(ACTIVE_BOOKING_STORAGE_KEY, JSON.stringify(ref))
  } catch {
    // Storage unavailable: the hold simply won't survive a reload.
  }
}

export function clearActiveBooking(): void {
  try {
    window.localStorage.removeItem(ACTIVE_BOOKING_STORAGE_KEY)
  } catch {
    // Storage unavailable: nothing to clean up.
  }
}
