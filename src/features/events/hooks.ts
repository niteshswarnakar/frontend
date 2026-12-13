import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { createEvent, fetchEvent, fetchEvents } from './api'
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

export function useCreateEvent() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createEvent,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: eventKeys.list() })
    },
  })
}
