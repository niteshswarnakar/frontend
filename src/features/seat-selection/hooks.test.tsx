import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { ReactNode } from 'react'

import { useEventSeats } from './hooks'

const fetchEventSeatsMock = vi.hoisted(() => vi.fn())

vi.mock('./api', () => ({
  fetchEventSeats: fetchEventSeatsMock,
}))

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }
}

describe('useEventSeats', () => {
  beforeEach(() => {
    fetchEventSeatsMock.mockReset()
    fetchEventSeatsMock.mockResolvedValue({ seats: [], tiers: [] })
  })

  it('refetches on every mount (navigating into the seat grid)', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    const wrapper = createWrapper(queryClient)

    const first = renderHook(() => useEventSeats('e1'), { wrapper })
    await waitFor(() => expect(first.result.current.isSuccess).toBe(true))
    expect(fetchEventSeatsMock).toHaveBeenCalledTimes(1)
    first.unmount()

    const second = renderHook(() => useEventSeats('e1'), { wrapper })
    await waitFor(() => expect(fetchEventSeatsMock).toHaveBeenCalledTimes(2))
    expect(second.result.current.isSuccess).toBe(true)
  })
})
