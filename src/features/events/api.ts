import { api } from '@/api/client'
import { unwrap } from '@/api/request'

import type { EventDetail } from '@/types'

export async function fetchEvents(): Promise<EventDetail[]> {
  const { data, response } = await api.GET('/events')
  return unwrap<EventDetail[]>({ data, response })
}

export async function fetchEvent(eventId: string): Promise<EventDetail> {
  const { data, response } = await api.GET('/events/{id}', {
    params: { path: { id: eventId } },
  })
  return unwrap<EventDetail>({ data, response })
}
