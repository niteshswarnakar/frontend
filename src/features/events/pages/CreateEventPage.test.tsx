import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { CreateEventPage } from './CreateEventPage'

const createMutateMock = vi.hoisted(() => vi.fn())

vi.mock('../hooks', () => ({
  useCreateEvent: () => ({
    mutate: createMutateMock,
    isPending: false,
    error: null,
  }),
  useEvents: vi.fn(),
  useEvent: vi.fn(),
}))

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/events/new']}>
      <Routes>
        <Route path="/events/new" element={<CreateEventPage />} />
        <Route path="/events/:eventId" element={<div>Event detail</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

async function fillBasics(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Event name'), 'Neon Nights')
  await user.type(screen.getByLabelText('Venue'), 'City Arena')
  fireEvent.change(screen.getByLabelText('Start date and time'), {
    target: { value: '2027-01-15T20:00' },
  })
}

describe('CreateEventPage', () => {
  beforeEach(() => {
    createMutateMock.mockReset()
  })

  it('requires name, venue, a future start, and at least one tier with seats', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('button', { name: 'Create event' }))

    expect(screen.getByText('Event name is required.')).toBeInTheDocument()
    expect(screen.getByText('Venue is required.')).toBeInTheDocument()
    expect(screen.getByText('Start date and time are required.')).toBeInTheDocument()
    expect(screen.getByText('Add at least one ticket tier with seats.')).toBeInTheDocument()
    expect(createMutateMock).not.toHaveBeenCalled()
  })

  it('rejects a past start date', async () => {
    const user = userEvent.setup()
    renderPage()

    await fillBasics(user)
    fireEvent.change(screen.getByLabelText('Start date and time'), {
      target: { value: '2020-01-01T20:00' },
    })
    await user.type(screen.getByLabelText('GA seats'), '50')
    await user.click(screen.getByRole('button', { name: 'Create event' }))

    expect(screen.getByText('Pick a future start date and time.')).toBeInTheDocument()
    expect(createMutateMock).not.toHaveBeenCalled()
  })

  it('submits only tiers with seats and navigates to the new event', async () => {
    const user = userEvent.setup()
    createMutateMock.mockImplementation(
      (_variables: unknown, options?: { onSuccess?: (event: { id: string }) => void }) => {
        options?.onSuccess?.({ id: 'e-new' })
      },
    )
    renderPage()

    await fillBasics(user)
    await user.type(screen.getByLabelText('VIP seats'), '5')
    await user.clear(screen.getByLabelText('GA seats'))
    await user.type(screen.getByLabelText('GA seats'), '50')
    await user.click(screen.getByRole('button', { name: 'Create event' }))

    expect(createMutateMock).toHaveBeenCalledTimes(1)
    expect(createMutateMock).toHaveBeenCalledWith(
      {
        name: 'Neon Nights',
        venue: 'City Arena',
        starts_at: new Date('2027-01-15T20:00').toISOString(),
        ticket_tiers: [
          { name: 'vip', seat_count: 5 },
          { name: 'ga', seat_count: 50 },
        ],
      },
      expect.anything(),
    )
    expect(await screen.findByText('Event detail')).toBeInTheDocument()
  })
})
