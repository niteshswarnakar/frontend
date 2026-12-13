import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import type { Booking, EventDetail } from '@/types'

import { BookingTicket } from './BookingTicket'

const booking: Booking = {
  id: 'b1',
  booking_reference: 'BK-TEST123',
  event_id: 'e1',
  user_id: 'user-123',
  status: 'CONFIRMED',
  total_amount_dollar: 110,
  expires_at: '2026-07-01T20:06:00Z',
  seats: [
    { seat_id: 's1', label: 'VIP-1', tier: 'vip', price_dollar: 100 },
    { seat_id: 's2', label: 'GA-1', tier: 'ga', price_dollar: 10 },
  ],
  payments: [{ id: 'p1', status: 'SUCCEEDED', amount_dollar: 110, transaction_reference: 'txn_1' }],
}

const event: EventDetail = {
  id: 'e1',
  name: 'Neon Nights',
  venue: 'City Arena',
  starts_at: '2026-07-01T20:00:00Z',
  status: 'PUBLISHED',
  ticket_tiers: [],
  totals: { total: 0, available: 0, reserved: 0, sold: 0, unavailable: 0 },
}

describe('BookingTicket', () => {
  it('shows event, venue, seats with tiers/prices, total and payment reference', () => {
    render(<BookingTicket booking={booking} event={event} />)

    expect(screen.getByRole('heading', { name: 'Neon Nights' })).toBeInTheDocument()
    expect(screen.getByText('City Arena')).toBeInTheDocument()
    expect(screen.getByText('VIP-1')).toBeInTheDocument()
    expect(screen.getByText('VIP')).toBeInTheDocument()
    expect(screen.getByText('GA-1')).toBeInTheDocument()
    expect(screen.getByText('GA')).toBeInTheDocument()
    expect(screen.getAllByText('$110').length).toBeGreaterThan(0)
    expect(screen.getByText('BK-TEST123')).toBeInTheDocument()
    expect(screen.getByText(/Txn txn_1/)).toBeInTheDocument()
    expect(screen.getByText('Confirmed')).toBeInTheDocument()
  })

  it('renders fallbacks when event details are unavailable', () => {
    render(<BookingTicket booking={booking} event={null} />)

    expect(screen.getByRole('heading', { name: 'Your event' })).toBeInTheDocument()
    expect(screen.getByText('Venue to be confirmed')).toBeInTheDocument()
    expect(screen.getByText('Date to be confirmed')).toBeInTheDocument()
  })

  it('calls onDownload when the download button is clicked', async () => {
    const onDownload = vi.fn()
    render(<BookingTicket booking={booking} event={event} onDownload={onDownload} />)

    await userEvent.setup().click(screen.getByRole('button', { name: /Download ticket/ }))

    expect(onDownload).toHaveBeenCalledTimes(1)
  })
})
