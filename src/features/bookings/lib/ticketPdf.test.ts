import { beforeEach, describe, expect, it, vi } from 'vitest'

import { generateTicketPdf } from './ticketPdf'

import type { Booking, EventDetail } from '@/types'

const textsMock = vi.hoisted(() => [] as string[])
const saveMock = vi.hoisted(() => vi.fn())

vi.mock('jspdf', () => ({
  jsPDF: class MockJsPdf {
    setFillColor = vi.fn()
    setDrawColor = vi.fn()
    setLineWidth = vi.fn()
    setFont = vi.fn()
    setFontSize = vi.fn()
    setTextColor = vi.fn()
    roundedRect = vi.fn()
    rect = vi.fn()
    line = vi.fn()
    setLineDashPattern = vi.fn()
    text = (text: unknown) => {
      textsMock.push(String(text))
    }
    save = saveMock
  },
}))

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

describe('generateTicketPdf', () => {
  beforeEach(() => {
    textsMock.length = 0
    saveMock.mockReset()
  })

  it('draws a ticket with event, seats, tiers, total and reference, then saves by reference', () => {
    const filename = generateTicketPdf(booking, event)

    expect(filename).toBe('BK-TEST123-ticket.pdf')
    expect(saveMock).toHaveBeenCalledWith('BK-TEST123-ticket.pdf')
    expect(textsMock).toContain('Neon Nights')
    expect(textsMock).toContain('City Arena')
    expect(textsMock).toContain('VIP-1')
    expect(textsMock).toContain('VIP')
    expect(textsMock).toContain('GA-1')
    expect(textsMock).toContain('$110')
    expect(textsMock).toContain('BK-TEST123')
    expect(textsMock.some((text) => text.includes('txn_1'))).toBe(true)
  })

  it('falls back to generic event text when the event is unavailable', () => {
    generateTicketPdf(booking, null)

    expect(textsMock).toContain('Your event')
    expect(textsMock).toContain('Venue to be confirmed')
  })
})
