import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/api/errors'

import type { Booking, EventSeatsSnapshot } from '@/types'

import { SeatSelectionPage } from './SeatSelectionPage'

const useEventSeatsMock = vi.hoisted(() => vi.fn())
const refetchMock = vi.hoisted(() => vi.fn())
const useBookingMock = vi.hoisted(() => vi.fn())
const createMutateMock = vi.hoisted(() => vi.fn())
const addSeatMutateMock = vi.hoisted(() => vi.fn())
const removeSeatMutateMock = vi.hoisted(() => vi.fn())
const payMutateMock = vi.hoisted(() => vi.fn())

vi.mock('../hooks', () => ({
  useEventSeats: useEventSeatsMock,
}))

vi.mock('@/features/bookings/hooks', () => ({
  useBooking: useBookingMock,
  useCreateBooking: () => ({ mutate: createMutateMock, isPending: false, error: null }),
  useAddBookingSeat: () => ({ mutate: addSeatMutateMock, isPending: false, error: null }),
  useRemoveBookingSeat: () => ({ mutate: removeSeatMutateMock, isPending: false, error: null }),
  usePayBooking: () => ({ mutate: payMutateMock, isPending: false, error: null }),
}))

const snapshot: EventSeatsSnapshot = {
  tiers: [
    {
      id: 't-ga',
      name: 'ga',
      display_name: 'GA',
      price_dollar: 10,
      availability: { total: 3, available: 2, reserved: 0, sold: 1, unavailable: 0 },
    },
  ],
  seats: [
    { id: 's-ga-1', label: 'GA-1', tier: 'ga', seat_number: 1, status: 'AVAILABLE' },
    { id: 's-ga-2', label: 'GA-2', tier: 'ga', seat_number: 2, status: 'AVAILABLE' },
    { id: 's-ga-3', label: 'GA-3', tier: 'ga', seat_number: 3, status: 'SOLD' },
  ],
}

const ga1Snapshot = { seat_id: 's-ga-1', label: 'GA-1', tier: 'ga' as const, price_dollar: 10 }
const ga2Snapshot = { seat_id: 's-ga-2', label: 'GA-2', tier: 'ga' as const, price_dollar: 10 }

function makeBooking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: 'b1',
    booking_reference: 'BK-TEST',
    event_id: 'e1',
    user_id: 'user-1',
    status: 'PENDING_PAYMENT',
    total_amount_dollar: 10,
    expires_at: new Date(Date.now() + 6 * 60_000).toISOString(),
    seats: [ga1Snapshot],
    payments: [],
    ...overrides,
  }
}

interface MutateOptions {
  onSuccess?: (booking: Booking) => void
  onError?: (error: unknown) => void
  onSettled?: () => void
}

function succeedWith(booking: Booking) {
  return (_variables: unknown, options?: MutateOptions) => {
    options?.onSuccess?.(booking)
    options?.onSettled?.()
  }
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/events/e1/seats']}>
      <Routes>
        <Route path="/events/:eventId/seats" element={<SeatSelectionPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

function storedActiveBooking(): unknown {
  const raw = window.localStorage.getItem('ticket-booking:active-booking')
  return raw ? JSON.parse(raw) : null
}

function seedActiveBooking() {
  window.localStorage.setItem(
    'ticket-booking:active-booking',
    JSON.stringify({ eventId: 'e1', bookingId: 'b1' }),
  )
}

describe('SeatSelectionPage tap flow (server-driven)', () => {
  beforeEach(() => {
    window.localStorage.clear()
    useEventSeatsMock.mockReset()
    useBookingMock.mockReset()
    createMutateMock.mockReset()
    addSeatMutateMock.mockReset()
    removeSeatMutateMock.mockReset()
    payMutateMock.mockReset()
    refetchMock.mockReset()
    useEventSeatsMock.mockReturnValue({
      data: snapshot,
      isPending: false,
      isError: false,
      error: null,
      refetch: refetchMock,
    })
    useBookingMock.mockReturnValue({
      data: undefined,
      isPending: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    })
  })

  it('first tap creates a hold, second tap on the same seat releases it (booking deleted)', async () => {
    const user = userEvent.setup()
    createMutateMock.mockImplementation(succeedWith(makeBooking()))
    removeSeatMutateMock.mockImplementation(
      succeedWith(makeBooking({ seats: [], total_amount_dollar: 0 })),
    )

    renderPage()

    await user.click(screen.getByRole('button', { name: 'Seat GA-1, GA, available' }))

    expect(createMutateMock).toHaveBeenCalledWith(
      {
        eventId: 'e1',
        seatIds: ['s-ga-1'],
        idempotencyKey: expect.any(String),
      },
      expect.anything(),
    )
    const mine = screen.getByRole('button', { name: 'Seat GA-1, GA, reserved by you' })
    expect(mine).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('1 seat(s)')).toBeInTheDocument()
    expect(screen.getByText(/Hold expires in \d+:\d{2}/)).toBeInTheDocument()
    expect(storedActiveBooking()).toEqual({ eventId: 'e1', bookingId: 'b1' })

    await user.click(mine)

    expect(removeSeatMutateMock).toHaveBeenCalledWith(
      { bookingId: 'b1', seatId: 's-ga-1' },
      expect.anything(),
    )
    expect(screen.getByRole('button', { name: 'Seat GA-1, GA, available' })).toBeInTheDocument()
    expect(screen.getByText('Tap an available seat to hold it for 6 minutes.')).toBeInTheDocument()
    expect(storedActiveBooking()).toBeNull()
  })

  it('tap with an active booking adds the seat to the same hold', async () => {
    const user = userEvent.setup()
    useBookingMock.mockReturnValue({
      data: makeBooking(),
      isPending: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    })
    addSeatMutateMock.mockImplementation(
      succeedWith(makeBooking({ seats: [ga1Snapshot, ga2Snapshot], total_amount_dollar: 20 })),
    )
    seedActiveBooking()

    renderPage()

    await user.click(screen.getByRole('button', { name: 'Seat GA-2, GA, available' }))

    expect(addSeatMutateMock).toHaveBeenCalledWith(
      { bookingId: 'b1', seatId: 's-ga-2' },
      expect.anything(),
    )
    expect(createMutateMock).not.toHaveBeenCalled()
    expect(
      screen.getByRole('button', { name: 'Seat GA-2, GA, reserved by you' }),
    ).toBeInTheDocument()
    expect(screen.getByText('2 seat(s)')).toBeInTheDocument()
    expect(screen.getAllByText('$20').length).toBeGreaterThan(0)
  })

  it('reuses the idempotency key only when retrying the same tap', async () => {
    const user = userEvent.setup()
    let attempt = 0
    createMutateMock.mockImplementation((_variables: unknown, options?: MutateOptions) => {
      attempt += 1
      if (attempt === 1) {
        options?.onError?.(new ApiError('seat unavailable', 409))
        options?.onSettled?.()
        return
      }
      options?.onSuccess?.(makeBooking())
      options?.onSettled?.()
    })

    renderPage()

    await user.click(screen.getByRole('button', { name: 'Seat GA-1, GA, available' }))
    await user.click(screen.getByRole('button', { name: 'Seat GA-1, GA, available' }))

    const keys = createMutateMock.mock.calls.map(
      (call) => (call[0] as { idempotencyKey: string }).idempotencyKey,
    )
    expect(keys).toHaveLength(2)
    expect(keys[0]).toBeTruthy()
    expect(keys[1]).toBe(keys[0])
  })

  it('does not call the API for sold seats', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('button', { name: 'Seat GA-3, GA, sold' }))

    expect(createMutateMock).not.toHaveBeenCalled()
    expect(addSeatMutateMock).not.toHaveBeenCalled()
    expect(removeSeatMutateMock).not.toHaveBeenCalled()
  })

  it('pay success shows the confirmation with reference, seats, total and transaction', async () => {
    const user = userEvent.setup()
    useBookingMock.mockReturnValue({
      data: makeBooking(),
      isPending: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    })
    payMutateMock.mockImplementation(
      succeedWith(
        makeBooking({
          status: 'CONFIRMED',
          payments: [
            {
              id: 'p1',
              status: 'SUCCEEDED',
              amount_dollar: 10,
              transaction_reference: 'txn_1',
            },
          ],
        }),
      ),
    )
    seedActiveBooking()

    renderPage()

    await user.type(screen.getByLabelText('Card last 4 digits'), '4242')
    await user.click(screen.getByRole('button', { name: /Pay \$10/ }))

    expect(payMutateMock).toHaveBeenCalledWith(
      { bookingId: 'b1', cardLastFour: '4242' },
      expect.anything(),
    )
    expect(screen.getByText('Booking confirmed')).toBeInTheDocument()
    expect(screen.getByText('BK-TEST')).toBeInTheDocument()
    expect(screen.getByText('txn_1')).toBeInTheDocument()
    expect(screen.getByText('GA-1')).toBeInTheDocument()
  })

  it('declined payment (0000) clears the hold and shows the failure message', async () => {
    const user = userEvent.setup()
    useBookingMock.mockReturnValue({
      data: makeBooking(),
      isPending: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    })
    payMutateMock.mockImplementation(
      succeedWith(
        makeBooking({
          status: 'FAILED',
          seats: [],
          payments: [{ id: 'p1', status: 'FAILED', amount_dollar: 10 }],
        }),
      ),
    )
    seedActiveBooking()

    renderPage()

    await user.type(screen.getByLabelText('Card last 4 digits'), '0000')
    await user.click(screen.getByRole('button', { name: /Pay \$10/ }))

    expect(screen.getByText(/Payment failed/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Seat GA-1, GA, available' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Card last 4 digits')).not.toBeInTheDocument()
  })

  it('restores a saved pending hold on load (my seats + countdown)', () => {
    window.localStorage.setItem(
      'ticket-booking:active-booking',
      JSON.stringify({ eventId: 'e1', bookingId: 'b1' }),
    )
    useBookingMock.mockReturnValue({
      data: makeBooking(),
      isPending: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    })

    renderPage()

    expect(screen.getByRole('button', { name: 'Seat GA-1, GA, reserved by you' })).toBeEnabled()
    expect(screen.getByText('1 seat(s)')).toBeInTheDocument()
    expect(createMutateMock).not.toHaveBeenCalled()
  })

  it('clears a saved hold that 404s on restore', async () => {
    window.localStorage.setItem(
      'ticket-booking:active-booking',
      JSON.stringify({ eventId: 'e1', bookingId: 'b1' }),
    )
    useBookingMock.mockReturnValue({
      data: undefined,
      isPending: false,
      isError: true,
      error: new ApiError('booking not found', 404),
      refetch: vi.fn(),
    })

    renderPage()

    expect(
      await screen.findByRole('button', { name: 'Seat GA-1, GA, available' }),
    ).toBeInTheDocument()
    expect(storedActiveBooking()).toBeNull()
  })
})
