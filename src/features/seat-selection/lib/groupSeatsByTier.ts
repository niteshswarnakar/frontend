import type { Seat, TicketTierName } from '@/types'

/** Groups seats by tier name, preserving the API's seat order within each tier. */
export function groupSeatsByTier(seats: Seat[]): Map<TicketTierName, Seat[]> {
  const seatsByTier = new Map<TicketTierName, Seat[]>()
  for (const seat of seats) {
    const list = seatsByTier.get(seat.tier) ?? []
    list.push(seat)
    seatsByTier.set(seat.tier, list)
  }
  return seatsByTier
}
