import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { Booking } from '@/types'

import { BookingDetailPage } from './BookingDetailPage'

const useBookingMock = vi.hoisted(() => vi.fn())
const payMutateMock = vi.hoisted(() => vi.fn())
const generateTicketPdfMock = vi.hoisted(() => vi.fn())

vi.mock('../hooks', () => ({
  useBooking: useBookingMock,
  usePayBooking: () => ({
    mutate: payMutateMock,
    isPending: false,
    error: null,
  }),
}))

vi.mock('@/features/events/hooks', () => ({
  useEvent: () => ({
    data: {
      id: 'e1',
      name: 'Neon Nights',
      venue: 'City Arena',
      starts_at: '2026-07-01T20:00:00Z',
      status: 'PUBLISHED',
      ticket_tiers: [],
      totals: { total: 0, available: 0, reserved: 0, sold: 0, unavailable: 0 },
    },
    isPending: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  }),
}))

vi.mock('../lib/ticketPdf', () => ({
  generateTicketPdf: generateTicketPdfMock,
}))

function makeBooking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: 'b1',
    booking_reference: 'BK-TEST123',
    event_id: 'e1',
    user_id: 'user-123',
    status: 'PENDING_PAYMENT',
    total_amount_dollar: 20,
    expires_at: new Date(Date.now() + 5 * 60_000).toISOString(),
    seats: [
      { seat_id: 's1', label: 'GA-1', tier: 'ga', price_dollar: 10 },
      { seat_id: 's2', label: 'GA-2', tier: 'ga', price_dollar: 10 },
    ],
    payments: [],
    ...overrides,
  }
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/bookings/b1']}>
      <Routes>
        <Route path="/bookings/:bookingId" element={<BookingDetailPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('BookingDetailPage', () => {
  beforeEach(() => {
    useBookingMock.mockReset()
    payMutateMock.mockReset()
    generateTicketPdfMock.mockReset()
  })

  it('shows seat snapshots, total and hold countdown while pending payment', () => {
    useBookingMock.mockReturnValue({
      data: makeBooking(),
      isPending: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    })

    renderPage()

    expect(screen.getByText('Booking BK-TEST123')).toBeInTheDocument()
    expect(screen.getByText('Pending payment')).toBeInTheDocument()
    expect(screen.getByText('GA-1')).toBeInTheDocument()
    expect(screen.getByText('GA-2')).toBeInTheDocument()
    expect(screen.getByText('$20')).toBeInTheDocument()
    expect(screen.getByText(/Seats held for \d+:\d{2}/)).toBeInTheDocument()
    expect(screen.getByLabelText('Demo payment code')).toBeInTheDocument()
    expect(screen.getByText(/Test payment codes/)).toBeInTheDocument()
    expect(screen.getByText(/Successful payment/)).toBeInTheDocument()
    expect(screen.getByText(/Failed payment/)).toBeInTheDocument()
    expect(screen.getByLabelText('Demo payment code')).toHaveAttribute('autocomplete', 'off')
    expect(screen.getByLabelText('Demo payment code')).toHaveAttribute('maxlength', '4')
  })

  it('pay rejects empty/short codes, then submits 4242 to the backend', async () => {
    const user = userEvent.setup()
    useBookingMock.mockReturnValue({
      data: makeBooking(),
      isPending: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    })

    renderPage()

    const input = screen.getByLabelText('Demo payment code')
    await user.click(screen.getByRole('button', { name: 'Pay $20' }))
    expect(screen.getByText('Enter your demo payment code.')).toBeInTheDocument()
    expect(payMutateMock).not.toHaveBeenCalled()

    await user.type(input, '12')
    await user.click(screen.getByRole('button', { name: 'Pay $20' }))
    expect(screen.getByText('Enter exactly 4 digits.')).toBeInTheDocument()
    expect(payMutateMock).not.toHaveBeenCalled()

    await user.clear(input)
    await user.type(input, '4242')
    await user.click(screen.getByRole('button', { name: 'Pay $20' }))

    expect(payMutateMock).toHaveBeenCalledWith(
      { bookingId: 'b1', cardLastFour: '4242' },
      expect.anything(),
    )
  })

  it('any code other than 4242 fails without a backend call, keeps the hold, and allows retry', async () => {
    const user = userEvent.setup()
    useBookingMock.mockReturnValue({
      data: makeBooking(),
      isPending: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    })

    renderPage()

    const input = screen.getByLabelText('Demo payment code')
    await user.type(input, '0000')
    await user.click(screen.getByRole('button', { name: 'Pay $20' }))

    expect(payMutateMock).not.toHaveBeenCalled()
    expect(screen.getByText(/Payment failed — this demo code was declined/)).toBeInTheDocument()
    expect(screen.getByText(/Only 4242 succeeds/)).toBeInTheDocument()
    expect(screen.getByText(/Your seats are still held/)).toBeInTheDocument()
    expect(screen.getByLabelText('Demo payment code')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Pay $20' })).toBeInTheDocument()

    // Another non-4242 code (1234) also fails without reaching the backend.
    await user.type(input, '1234')
    await user.click(screen.getByRole('button', { name: 'Pay $20' }))
    expect(payMutateMock).not.toHaveBeenCalled()
    expect(screen.getByText(/Payment failed — this demo code was declined/)).toBeInTheDocument()

    await user.type(input, '4242')
    await user.click(screen.getByRole('button', { name: 'Pay $20' }))
    expect(payMutateMock).toHaveBeenCalledWith(
      { bookingId: 'b1', cardLastFour: '4242' },
      expect.anything(),
    )
  })

  it('confirmed booking shows the ticket with PDF download and no pay form', async () => {
    const user = userEvent.setup()
    useBookingMock.mockReturnValue({
      data: makeBooking({
        status: 'CONFIRMED',
        payments: [
          { id: 'p1', status: 'SUCCEEDED', amount_dollar: 20, transaction_reference: 'txn_1' },
        ],
      }),
      isPending: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    })

    renderPage()

    expect(screen.getByText(/Payment confirmed/)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Your ticket' })).toBeInTheDocument()
    expect(screen.getByText('Neon Nights')).toBeInTheDocument()
    expect(screen.getByText('Succeeded')).toBeInTheDocument()
    expect(screen.queryByLabelText('Demo payment code')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Download ticket/ }))
    await waitFor(() =>
      expect(generateTicketPdfMock).toHaveBeenCalledWith(
        expect.objectContaining({ booking_reference: 'BK-TEST123' }),
        expect.objectContaining({ name: 'Neon Nights' }),
      ),
    )
  })

  it('failed booking (declined card) explains the release and links back to seat selection', () => {
    useBookingMock.mockReturnValue({
      data: makeBooking({
        status: 'FAILED',
        payments: [{ id: 'p1', status: 'FAILED', amount_dollar: 20 }],
      }),
      isPending: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    })

    renderPage()

    expect(screen.getByText(/Payment was declined/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Pick seats again' })).toHaveAttribute(
      'href',
      '/events/e1/seats',
    )
    expect(screen.queryByLabelText('Demo payment code')).not.toBeInTheDocument()
  })

  it('shows an error state when the booking cannot be loaded (e.g. expired and deleted)', async () => {
    useBookingMock.mockReturnValue({
      data: undefined,
      isPending: false,
      isError: true,
      error: new Error('booking not found'),
      refetch: vi.fn(),
    })

    renderPage()

    expect(await screen.findByRole('alert')).toHaveTextContent('booking not found')
    expect(screen.queryByLabelText('Demo payment code')).not.toBeInTheDocument()
  })
})
