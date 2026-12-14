import { StrictMode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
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
const removeSeatMutateAsyncMock = vi.hoisted(() => vi.fn())
const removeSeatDirectMock = vi.hoisted(() => vi.fn())
const payMutateMock = vi.hoisted(() => vi.fn())

vi.mock('../hooks', () => ({
  useEventSeats: useEventSeatsMock,
}))

vi.mock('@/features/bookings/hooks', () => ({
  useBooking: useBookingMock,
  useCreateBooking: () => ({ mutate: createMutateMock, isPending: false, error: null }),
  useAddBookingSeat: () => ({ mutate: addSeatMutateMock, isPending: false, error: null }),
  useRemoveBookingSeat: () => ({
    mutate: removeSeatMutateMock,
    mutateAsync: removeSeatMutateAsyncMock,
    isPending: false,
    error: null,
  }),
  usePayBooking: () => ({ mutate: payMutateMock, isPending: false, error: null }),
}))

vi.mock('@/features/bookings/api', () => ({
  removeSeatFromBooking: removeSeatDirectMock,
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
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/events/e1/seats']}>
        <Routes>
          <Route path="/events/:eventId/seats" element={<SeatSelectionPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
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
    removeSeatMutateAsyncMock.mockReset()
    removeSeatDirectMock.mockReset()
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
    // First tap starts the 6-minute hold countdown (from expires_at).
    expect(screen.getByText(/Hold expires in [56]:\d{2}/)).toBeInTheDocument()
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

  it('Release seats deletes every held seat and clears the hold', async () => {
    const user = userEvent.setup()
    useBookingMock.mockReturnValue({
      data: makeBooking({ seats: [ga1Snapshot, ga2Snapshot], total_amount_dollar: 20 }),
      isPending: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    })
    seedActiveBooking()
    removeSeatMutateAsyncMock
      .mockResolvedValueOnce(makeBooking({ seats: [ga2Snapshot], total_amount_dollar: 10 }))
      .mockResolvedValueOnce(makeBooking({ seats: [], total_amount_dollar: 0 }))

    renderPage()

    await user.click(screen.getByRole('button', { name: 'Release seats' }))

    expect(removeSeatMutateAsyncMock).toHaveBeenCalledTimes(2)
    expect(removeSeatMutateAsyncMock).toHaveBeenNthCalledWith(1, {
      bookingId: 'b1',
      seatId: 's-ga-1',
    })
    expect(removeSeatMutateAsyncMock).toHaveBeenNthCalledWith(2, {
      bookingId: 'b1',
      seatId: 's-ga-2',
    })
    expect(screen.getByText('Your seats were released.')).toBeInTheDocument()
    expect(screen.getByText('Tap an available seat to hold it for 6 minutes.')).toBeInTheDocument()
    expect(storedActiveBooking()).toBeNull()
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

    await user.type(screen.getByLabelText('Demo payment code'), '4242')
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

  it('pay with an invalid demo code shows an error and does not call the gateway', async () => {
    const user = userEvent.setup()
    useBookingMock.mockReturnValue({
      data: makeBooking(),
      isPending: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    })
    seedActiveBooking()

    renderPage()

    await user.type(screen.getByLabelText('Demo payment code'), '12')
    await user.click(screen.getByRole('button', { name: /Pay \$10/ }))

    expect(screen.getByText('Enter exactly 4 digits.')).toBeInTheDocument()
    expect(screen.getByText(/Test payment codes/)).toBeInTheDocument()
    expect(payMutateMock).not.toHaveBeenCalled()
  })

  it('any code other than 4242 fails without releasing the hold, then 4242 confirms on retry', async () => {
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

    const input = screen.getByLabelText('Demo payment code')
    await user.type(input, '0000')
    await user.click(screen.getByRole('button', { name: /Pay \$10/ }))

    expect(payMutateMock).not.toHaveBeenCalled()
    expect(screen.getByText(/Payment failed — this demo code was declined/)).toBeInTheDocument()
    expect(screen.getByText(/Only 4242 succeeds/)).toBeInTheDocument()
    expect(screen.getByText(/still held/)).toBeInTheDocument()
    // Hold preserved: pay form + held seats are still shown for a retry.
    expect(screen.getByRole('button', { name: /Pay \$10/ })).toBeInTheDocument()
    expect(screen.getByText('GA-1')).toBeInTheDocument()

    // Another non-4242 code (1234) also fails without reaching the backend.
    await user.type(input, '1234')
    await user.click(screen.getByRole('button', { name: /Pay \$10/ }))
    expect(payMutateMock).not.toHaveBeenCalled()
    expect(screen.getByText(/Payment failed — this demo code was declined/)).toBeInTheDocument()

    await user.type(input, '4242')
    await user.click(screen.getByRole('button', { name: /Pay \$10/ }))

    expect(payMutateMock).toHaveBeenCalledWith(
      { bookingId: 'b1', cardLastFour: '4242' },
      expect.anything(),
    )
    expect(screen.queryByText(/Payment failed/)).not.toBeInTheDocument()
    expect(screen.getByText('Booking confirmed')).toBeInTheDocument()
  })

  it('releases held seats when the page is left (unmount)', async () => {
    useBookingMock.mockReturnValue({
      data: makeBooking({ seats: [ga1Snapshot, ga2Snapshot], total_amount_dollar: 20 }),
      isPending: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    })
    seedActiveBooking()
    removeSeatDirectMock.mockResolvedValue(makeBooking({ seats: [] }))

    const { unmount } = renderPage()
    expect(screen.getByText('2 seat(s)')).toBeInTheDocument()

    unmount()

    await waitFor(() => expect(removeSeatDirectMock).toHaveBeenCalledTimes(2))
    expect(removeSeatDirectMock).toHaveBeenNthCalledWith(1, 'b1', 's-ga-1')
    expect(removeSeatDirectMock).toHaveBeenNthCalledWith(2, 'b1', 's-ga-2')
  })

  it('releases held seats via keepalive DELETEs on pagehide (tab close/quit)', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true })
    vi.stubGlobal('fetch', fetchMock)
    useBookingMock.mockReturnValue({
      data: makeBooking({ seats: [ga1Snapshot, ga2Snapshot], total_amount_dollar: 20 }),
      isPending: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    })
    seedActiveBooking()

    try {
      renderPage()
      expect(screen.getByText('2 seat(s)')).toBeInTheDocument()

      fireEvent(window, new Event('pagehide'))

      expect(fetchMock).toHaveBeenCalledTimes(2)
      const urls = fetchMock.mock.calls.map((call) => String(call[0]))
      expect(urls[0]).toContain('/bookings/b1/seats/s-ga-1')
      expect(urls[1]).toContain('/bookings/b1/seats/s-ga-2')
      for (const call of fetchMock.mock.calls) {
        const init = call[1] as RequestInit
        expect(init.method).toBe('DELETE')
        expect(init.keepalive).toBe(true)
        expect((init.headers as Record<string, string>)['X-User-ID']).toEqual(expect.any(String))
      }
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('does not release on StrictMode simulated remount', async () => {
    useBookingMock.mockReturnValue({
      data: makeBooking(),
      isPending: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    })
    seedActiveBooking()
    removeSeatDirectMock.mockResolvedValue(makeBooking({ seats: [] }))

    render(
      <StrictMode>
        <QueryClientProvider
          client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
        >
          <MemoryRouter initialEntries={['/events/e1/seats']}>
            <Routes>
              <Route path="/events/:eventId/seats" element={<SeatSelectionPage />} />
            </Routes>
          </MemoryRouter>
        </QueryClientProvider>
      </StrictMode>,
    )

    expect(screen.getByText('1 seat(s)')).toBeInTheDocument()
    // Give the deferred unmount microtask a chance to (not) fire.
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(removeSeatDirectMock).not.toHaveBeenCalled()
  })

  it('scrolls to the top when entering the seat grid (full refresh)', () => {
    const scrollSpy = vi.fn()
    window.scrollTo = scrollSpy as typeof window.scrollTo

    renderPage()

    expect(scrollSpy).toHaveBeenCalledWith(0, 0)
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
