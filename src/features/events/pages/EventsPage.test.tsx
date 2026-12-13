import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/api/errors'

import { EventsPage } from './EventsPage'

const fetchEventsMock = vi.hoisted(() => vi.fn())

// The page's hook lives in `../hooks` and imports from `../api`; mock that
// resolved module (mocking `./api` here pointed at a non-existent file,
// so the real API was called and these tests never exercised the mocks).
vi.mock('../api', () => ({
  fetchEvents: fetchEventsMock,
  fetchEvent: vi.fn(),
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
      availability: { total: 110, available: 75, reserved: 18, sold: 17, unavailable: 0 },
    },
  ],
  totals: {
    total: 120,
    available: 80,
    reserved: 20,
    sold: 20,
    unavailable: 0,
  },
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/events']}>
        <EventsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('EventsPage', () => {
  beforeEach(() => {
    fetchEventsMock.mockReset()
  })

  it('shows a loading state, then the events with per-tier availability', async () => {
    fetchEventsMock.mockResolvedValue([event])

    renderPage()

    expect(screen.getByRole('status')).toHaveTextContent('Loading events…')
    expect(await screen.findByText('Neon Nights')).toBeInTheDocument()
    expect(screen.getByText('City Arena')).toBeInTheDocument()
    // Per-tier availability from the event payload, not just totals.
    expect(screen.getByText('5/10 available')).toBeInTheDocument()
    expect(screen.getByText('75/110 available')).toBeInTheDocument()
    expect(screen.getByText('80 of 120 seats available')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Select seats →' })).toHaveAttribute(
      'href',
      '/events/e1/seats',
    )
    expect(screen.getByRole('link', { name: /Create event/ })).toHaveAttribute(
      'href',
      '/events/new',
    )
    // Whole card is clickable: the title link is stretched over the card.
    const cardLink = screen.getByRole('link', { name: 'Neon Nights' })
    expect(cardLink).toHaveAttribute('href', '/events/e1')
    expect(cardLink.className).toContain('after:inset-0')
  })

  it('shows an error state with a retry action', async () => {
    fetchEventsMock.mockRejectedValue(new ApiError('event not found', 404))

    renderPage()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('event not found')
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })

  it('shows an empty state when there are no events', async () => {
    fetchEventsMock.mockResolvedValue([])

    renderPage()

    expect(await screen.findByText('No events published yet')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Create the first event' })).toHaveAttribute(
      'href',
      '/events/new',
    )
  })
})
