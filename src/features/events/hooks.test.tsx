import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { ReactNode } from 'react'

import { useEvent } from './hooks'

const fetchEventMock = vi.hoisted(() => vi.fn())

vi.mock('./api', () => ({
  fetchEvents: vi.fn(),
  fetchEvent: fetchEventMock,
  createEvent: vi.fn(),
}))

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }
}

const event = {
  id: 'e1',
  name: 'Neon Nights',
  venue: 'City Arena',
  starts_at: '2026-07-01T20:00:00Z',
  status: 'PUBLISHED' as const,
  ticket_tiers: [],
  totals: { total: 0, available: 0, reserved: 0, sold: 0, unavailable: 0 },
}

describe('useEvent', () => {
  beforeEach(() => {
    fetchEventMock.mockReset()
    fetchEventMock.mockResolvedValue(event)
  })

  it('refetches on every mount (navigating into the event detail page)', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    const wrapper = createWrapper(queryClient)

    const first = renderHook(() => useEvent('e1'), { wrapper })
    await waitFor(() => expect(first.result.current.isSuccess).toBe(true))
    expect(fetchEventMock).toHaveBeenCalledTimes(1)
    first.unmount()

    const second = renderHook(() => useEvent('e1'), { wrapper })
    await waitFor(() => expect(fetchEventMock).toHaveBeenCalledTimes(2))
    expect(second.result.current.isSuccess).toBe(true)
  })
})
