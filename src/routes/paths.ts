export const paths = {
  events: '/events',
  eventDetail: (eventId: string) => `/events/${eventId}`,
  seatSelection: (eventId: string) => `/events/${eventId}/seats`,
  bookings: '/bookings',
  payments: '/payments',
} as const
