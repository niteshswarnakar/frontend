import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/api/errors'

import { BookingsPage } from './BookingsPage'

const listLocalBookingIdsMock = vi.hoisted(() => vi.fn())
const forgetBookingIdMock = vi.hoisted(() => vi.fn())
const useBookingsMock = vi.hoisted(() => vi.fn())
const usePruneMissingBookingsMock = vi.hoisted(() => vi.fn())

vi.mock('../storage', () => ({
  listLocalBookingIds: listLocalBookingIdsMock,
  forgetBookingId: forgetBookingIdMock,
}))

vi.mock('../hooks', () => ({
  useBookings: useBookingsMock,
  usePruneMissingBookings: usePruneMissingBookingsMock,
}))

const booking = {
  id: 'b1',
  booking_reference: 'BK-TEST123',
  event_id: 'e1',
  user_id: 'user-123',
  status: 'PENDING_PAYMENT' as const,
  total_amount_dollar: 20,
  expires_at: new Date(Date.now() + 5 * 60_000).toISOString(),
  seats: [{ seat_id: 's1', label: 'GA-1', tier: 'ga' as const, price_dollar: 10 }],
  payments: [],
}

function successQuery() {
  return {
    data: booking,
    isPending: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  }
}

function errorQuery(error: unknown) {
  return {
    data: undefined,
    isPending: false,
    isError: true,
    error,
    refetch: vi.fn(),
  }
}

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
    forgetBookingIdMock.mockReset()
    useBookingsMock.mockReset()
    usePruneMissingBookingsMock.mockReset()
    // Mirror the real prune hook: 404 queries are missing and forgotten.
    usePruneMissingBookingsMock.mockImplementation(
      (ids: string[], queries: { error: unknown }[]) => {
        const missing = ids.filter(
          (_id, index) =>
            queries[index]?.error instanceof ApiError &&
            (queries[index]?.error as ApiError).status === 404,
        )
        missing.forEach((id) => forgetBookingIdMock(id))
        return new Set(missing)
      },
    )
  })

  it('shows an empty state when this browser has no bookings', () => {
    listLocalBookingIdsMock.mockReturnValue([])
    useBookingsMock.mockReturnValue([])

    renderPage()

    expect(screen.getByText('No bookings yet')).toBeInTheDocument()
  })

  it('lists locally created bookings fetched by id', () => {
    listLocalBookingIdsMock.mockReturnValue(['b1'])
    useBookingsMock.mockReturnValue([successQuery()])

    renderPage()

    expect(screen.getByText('BK-TEST123')).toBeInTheDocument()
    expect(screen.getByText(/1 seat\(s\): GA-1/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Continue to payment' })).toHaveAttribute(
      'href',
      '/bookings/b1',
    )
  })

  it('prunes dead (404) ids and renders only live bookings', () => {
    listLocalBookingIdsMock.mockReturnValue(['b1', 'dead'])
    useBookingsMock.mockReturnValue([
      successQuery(),
      errorQuery(new ApiError('booking not found', 404)),
    ])

    renderPage()

    expect(screen.getByText('BK-TEST123')).toBeInTheDocument()
    expect(screen.queryByText('Something went wrong')).not.toBeInTheDocument()
    expect(forgetBookingIdMock).toHaveBeenCalledWith('dead')
    expect(forgetBookingIdMock).not.toHaveBeenCalledWith('b1')
  })

  it('shows the empty state when every remembered booking is dead', () => {
    listLocalBookingIdsMock.mockReturnValue(['dead1', 'dead2'])
    useBookingsMock.mockReturnValue([
      errorQuery(new ApiError('booking not found', 404)),
      errorQuery(new ApiError('booking not found', 404)),
    ])

    renderPage()

    expect(screen.getByText('No bookings yet')).toBeInTheDocument()
    expect(forgetBookingIdMock).toHaveBeenCalledWith('dead1')
    expect(forgetBookingIdMock).toHaveBeenCalledWith('dead2')
  })

  it('shows a compact retry row for transient (non-404) errors', async () => {
    const user = userEvent.setup()
    listLocalBookingIdsMock.mockReturnValue(['b1'])
    const failing = errorQuery(new ApiError('database unavailable', 500))
    useBookingsMock.mockReturnValue([failing])

    renderPage()

    expect(screen.getByText('database unavailable')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(failing.refetch).toHaveBeenCalled()
    expect(forgetBookingIdMock).not.toHaveBeenCalled()
  })
})
