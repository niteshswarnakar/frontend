import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { BookingsPage } from './BookingsPage'

const listLocalBookingIdsMock = vi.hoisted(() => vi.fn())
const useBookingMock = vi.hoisted(() => vi.fn())

vi.mock('../storage', () => ({
  listLocalBookingIds: listLocalBookingIdsMock,
}))

vi.mock('../hooks', () => ({
  useBooking: useBookingMock,
}))

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/bookings']}>
      <BookingsPage />
    </MemoryRouter>,
  )
}

describe('BookingsPage', () => {
  beforeEach(() => {
    listLocalBookingIdsMock.mockReset()
    useBookingMock.mockReset()
  })

  it('shows an empty state when this browser has no bookings', () => {
    listLocalBookingIdsMock.mockReturnValue([])

    renderPage()

    expect(screen.getByText('No bookings yet')).toBeInTheDocument()
  })

  it('lists locally created bookings fetched by id', () => {
    listLocalBookingIdsMock.mockReturnValue(['b1'])
    useBookingMock.mockReturnValue({
      data: {
        id: 'b1',
        booking_reference: 'BK-TEST123',
        event_id: 'e1',
        user_id: 'user-123',
        status: 'PENDING_PAYMENT',
        total_amount_dollar: 20,
        expires_at: new Date(Date.now() + 5 * 60_000).toISOString(),
        seats: [{ seat_id: 's1', label: 'GA-1', tier: 'ga', price_dollar: 10 }],
        payments: [],
      },
      isPending: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    })

    renderPage()

    expect(screen.getByText('BK-TEST123')).toBeInTheDocument()
    expect(screen.getByText(/1 seat\(s\): GA-1/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Continue to payment' })).toHaveAttribute(
      'href',
      '/bookings/b1',
    )
  })
})
