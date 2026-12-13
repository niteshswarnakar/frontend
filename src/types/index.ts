import type { components } from '@/api/schema'

export type EventStatus = components['schemas']['EventStatus']
export type SeatStatus = components['schemas']['SeatStatus']
export type TicketTierName = components['schemas']['TicketTierName']
export type TierAvailability = components['schemas']['TierAvailability']
export type EventTierDetail = components['schemas']['EventTierDetail']
export type EventDetail = components['schemas']['EventDetailResponse']
export type CreatedEvent = components['schemas']['EventResponse']

export interface CreateEventTierInput {
  name: TicketTierName
  seat_count: number
}

export interface CreateEventInput {
  name: string
  venue: string
  /** ISO 8601 date-time */
  starts_at: string
  ticket_tiers: CreateEventTierInput[]
}
export type Seat = components['schemas']['SeatView']
export type EventSeatsSnapshot = components['schemas']['EventSeatsResponse']
export type BookingStatus = components['schemas']['BookingStatus']
export type PaymentStatus = components['schemas']['PaymentStatus']
export type Booking = components['schemas']['BookingResponse']
export type BookingSeat = components['schemas']['BookingSeatResponse']
export type Payment = components['schemas']['PaymentResponse']
