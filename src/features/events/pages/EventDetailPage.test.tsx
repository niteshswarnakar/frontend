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

  it('renders event info, totals, tier breakdown and a seat-selection link', async () => {
    fetchEventMock.mockResolvedValue(event)

    renderPage()

    expect(await screen.findByRole('heading', { name: 'Neon Nights' })).toBeInTheDocument()
    expect(screen.getByText('City Arena')).toBeInTheDocument()
    expect(screen.getByText('published')).toBeInTheDocument()

    // Totals stats
    expect(screen.getByText('Available')).toBeInTheDocument()
    expect(screen.getByText('Total')).toBeInTheDocument()

    // Per-tier rows with availability bars
    expect(screen.getByText('5 available')).toBeInTheDocument()
    expect(screen.getByText('Sold out')).toBeInTheDocument()
    expect(
      screen.getByRole('progressbar', { name: 'VIP: 5 of 10 seats available' }),
    ).toBeInTheDocument()

    expect(screen.getByRole('link', { name: 'Select seats' })).toHaveAttribute(
      'href',
      '/events/e1/seats',
    )
    expect(screen.getByRole('link', { name: 'All events' })).toHaveAttribute('href', '/events')
  })

  it('hides the seat-selection CTA when no seats are available', async () => {
    fetchEventMock.mockResolvedValue({
      ...event,
      totals: { ...event.totals, available: 0 },
    })

    renderPage()

    expect(await screen.findByText('No seats available right now.')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Select seats' })).not.toBeInTheDocument()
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
