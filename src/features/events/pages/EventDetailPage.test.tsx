import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/api/errors'

import { EventDetailPage } from './EventDetailPage'

const fetchEventMock = vi.hoisted(() => vi.fn())

vi.mock('../api', () => ({
  fetchEvents: vi.fn(),
  fetchEvent: fetchEventMock,
  createEvent: vi.fn(),
}))

// The detail page embeds the seat-selection grid; stub its seats query.
vi.mock('@/features/seat-selection/hooks', () => ({
  useEventSeats: () => ({
    data: {
      tiers: [
        {
          id: 't-ga',
          name: 'ga',
          display_name: 'GA',
          price_dollar: 10,
          availability: { total: 1, available: 1, reserved: 0, sold: 0, unavailable: 0 },
        },
      ],
      seats: [{ id: 's-ga-1', label: 'GA-1', tier: 'ga', seat_number: 1, status: 'AVAILABLE' }],
    },
    isPending: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  }),
}))

const event = {
  id: 'e1',
  name: 'Neon Nights',
  venue: 'City Arena',
  starts_at: '2026-07-01T20:00:00Z',
  status: 'PUBLISHED',
  ticket_tiers: [
    {
      id: 't-vip',
      name: 'vip',
      display_name: 'VIP',
      price_dollar: 100,
      availability: { total: 10, available: 5, reserved: 2, sold: 3, unavailable: 0 },
    },
    {
      id: 't-ga',
      name: 'ga',
      display_name: 'GA',
      price_dollar: 10,
      availability: { total: 110, available: 0, reserved: 10, sold: 100, unavailable: 0 },
    },
  ],
  totals: {
    total: 120,
    available: 5,
    reserved: 12,
    sold: 103,
    unavailable: 0,
  },
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/events/e1']}>
        <Routes>
          <Route path="/events/:eventId" element={<EventDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('EventDetailPage', () => {
  beforeEach(() => {
    fetchEventMock.mockReset()
  })

  it('renders event info, totals, tier breakdown and the seat grid inline', async () => {
    fetchEventMock.mockResolvedValue(event)

    renderPage()

    expect(await screen.findByRole('heading', { name: 'Neon Nights' })).toBeInTheDocument()
    expect(screen.getByText('City Arena')).toBeInTheDocument()
    expect(screen.getByText('published')).toBeInTheDocument()

    // Totals stats (the embedded seat grid adds its own availability text)
    expect(screen.getAllByText('Available').length).toBeGreaterThan(0)
    expect(screen.getByText('Total')).toBeInTheDocument()

    // Ticket tiers are compact in the side column.
    expect(screen.getByRole('heading', { name: 'Ticket tiers' })).toBeInTheDocument()
    expect(screen.getByText('5/10 available')).toBeInTheDocument()
    expect(screen.getByText('0/110 available')).toBeInTheDocument()

    // Seat grid is embedded directly — no "Select seats" navigation needed.
    expect(screen.getByRole('heading', { name: 'Select seats' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Seat GA-1, GA, available' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Select seats' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'All events' })).toHaveAttribute('href', '/events')
  })

  it('hides the seat grid for unpublished events', async () => {
    fetchEventMock.mockResolvedValue({ ...event, status: 'CANCELLED' })

    renderPage()

    expect(await screen.findByText('This event is not available for booking.')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Seat GA-1, GA, available' }),
    ).not.toBeInTheDocument()
  })

  it('shows an error state with a retry action', async () => {
    fetchEventMock.mockRejectedValue(new ApiError('event not found', 404))

    renderPage()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('event not found')
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
    expect(fetchEventMock).toHaveBeenCalledWith('e1')
  })
})
