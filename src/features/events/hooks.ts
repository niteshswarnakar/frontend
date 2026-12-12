import { useQuery } from '@tanstack/react-query'

import { fetchEvent, fetchEvents } from './api'
import { eventKeys } from './keys'

export function useEvents() {
  return useQuery({
    queryKey: eventKeys.list(),
    queryFn: fetchEvents,
  })
}

export function useEvent(eventId: string | undefined) {
  return useQuery({
    queryKey: eventKeys.detail(eventId ?? ''),
    queryFn: () => {
      if (!eventId) return Promise.reject(new Error('Event id is required'))
      return fetchEvent(eventId)
    },
    enabled: Boolean(eventId),
  })
}
