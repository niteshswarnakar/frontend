export const paths = {
  events: '/events',
  createEvent: '/events/new',
  eventDetail: (eventId: string) => `/events/${eventId}`,
  seatSelection: (eventId: string) => `/events/${eventId}/seats`,
  bookings: '/bookings',
  bookingDetail: (bookingId: string) => `/bookings/${bookingId}`,
  payments: '/payments',
} as const
