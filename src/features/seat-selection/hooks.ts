import { useQuery } from '@tanstack/react-query'

import { fetchEventSeats } from './api'
import { seatSelectionKeys } from './keys'

interface UseEventSeatsOptions {
  /** Poll interval in ms; omit to disable polling. */
  refetchInterval?: number
}

export function useEventSeats(eventId: string | undefined, options?: UseEventSeatsOptions) {
  return useQuery({
    queryKey: seatSelectionKeys.seats(eventId ?? ''),
    queryFn: () => {
      if (!eventId) return Promise.reject(new Error('Event id is required'))
      return fetchEventSeats(eventId)
    },
    enabled: Boolean(eventId),
    staleTime: 0,
    refetchInterval: options?.refetchInterval,
  })
}
