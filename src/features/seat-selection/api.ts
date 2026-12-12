import { api } from '@/api/client'
import { unwrap } from '@/api/request'

import type { EventSeatsSnapshot } from '@/types'

export async function fetchEventSeats(eventId: string): Promise<EventSeatsSnapshot> {
  const { data, response } = await api.GET('/events/{id}/seats', {
    params: { path: { id: eventId } },
  })
  return unwrap<EventSeatsSnapshot>({ data, response })
}
