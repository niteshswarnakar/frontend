import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/api/errors'

import { PaymentsPage } from './PaymentsPage'

const listLocalBookingIdsMock = vi.hoisted(() => vi.fn())
const forgetBookingIdMock = vi.hoisted(() => vi.fn())
const useBookingsMock = vi.hoisted(() => vi.fn())
const usePruneMissingBookingsMock = vi.hoisted(() => vi.fn())

vi.mock('@/features/bookings/storage', () => ({
  listLocalBookingIds: listLocalBookingIdsMock,
  forgetBookingId: forgetBookingIdMock,
}))

vi.mock('@/features/bookings/hooks', () => ({
  useBookings: useBookingsMock,
  usePruneMissingBookings: usePruneMissingBookingsMock,
}))

const paidBooking = {
  id: 'b1',
  booking_reference: 'BK-TEST123',
  event_id: 'e1',
  user_id: 'user-123',
  status: 'CONFIRMED' as const,
  total_amount_dollar: 20,
  expires_at: new Date(Date.now() + 5 * 60_000).toISOString(),
  seats: [{ seat_id: 's1', label: 'GA-1', tier: 'ga' as const, price_dollar: 10 }],
  payments: [
    { id: 'p1', status: 'SUCCEEDED' as const, amount_dollar: 10, transaction_reference: 'txn_1' },
  ],
}

function successQuery() {
  return { data: paidBooking, isPending: false, isError: false, error: null, refetch: vi.fn() }
}

function errorQuery(error: unknown) {
  return { data: undefined, isPending: false, isError: true, error, refetch: vi.fn() }
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/payments']}>
      <PaymentsPage />
    </MemoryRouter>,
  )
}

describe('PaymentsPage', () => {
  beforeEach(() => {
    listLocalBookingIdsMock.mockReset()
    forgetBookingIdMock.mockReset()
    useBookingsMock.mockReset()
    usePruneMissingBookingsMock.mockReset()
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

  it('lists payments from remembered bookings and prunes dead ids', () => {
    listLocalBookingIdsMock.mockReturnValue(['b1', 'dead'])
    useBookingsMock.mockReturnValue([
      successQuery(),
      errorQuery(new ApiError('booking not found', 404)),
    ])

    renderPage()

    expect(screen.getByText('BK-TEST123')).toBeInTheDocument()
    expect(screen.getByText('Succeeded')).toBeInTheDocument()
    expect(screen.getByText('txn_1')).toBeInTheDocument()
    expect(screen.queryByText('Something went wrong')).not.toBeInTheDocument()
    expect(forgetBookingIdMock).toHaveBeenCalledWith('dead')
  })

  it('shows the empty state when every remembered booking is dead', () => {
    listLocalBookingIdsMock.mockReturnValue(['dead'])
    useBookingsMock.mockReturnValue([errorQuery(new ApiError('booking not found', 404))])

    renderPage()

    expect(screen.getByText('No payments yet')).toBeInTheDocument()
    expect(forgetBookingIdMock).toHaveBeenCalledWith('dead')
  })
})
