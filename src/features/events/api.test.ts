import { beforeEach, describe, expect, it, vi } from 'vitest'

import { createEvent } from './api'

const postMock = vi.hoisted(() => vi.fn())

vi.mock('@/api/client', () => ({
  api: { POST: postMock, GET: vi.fn() },
}))

describe('events api', () => {
  beforeEach(() => {
    postMock.mockReset()
  })

  it('createEvent posts the payload and unwraps the created event', async () => {
    const created = {
      id: 'e-new',
      name: 'Neon Nights',
      venue: 'City Arena',
      starts_at: '2027-01-15T20:00:00.000Z',
      status: 'PUBLISHED',
      ticket_tiers: [
        { id: 't-ga', name: 'ga', display_name: 'GA', price_dollar: 10, seat_count: 50 },
      ],
    }
    postMock.mockResolvedValue({
      data: { data: created, error: false },
      response: new Response(JSON.stringify({ data: created, error: false }), { status: 200 }),
    })

    const input = {
      name: 'Neon Nights',
      venue: 'City Arena',
      starts_at: '2027-01-15T20:00:00.000Z',
      ticket_tiers: [{ name: 'ga' as const, seat_count: 50 }],
    }

    await expect(createEvent(input)).resolves.toEqual(created)
    expect(postMock).toHaveBeenCalledWith('/events', { body: input })
  })
})
