export const seatSelectionKeys = {
  all: ['seat-selection'] as const,
  seats: (eventId: string) => ['seat-selection', 'seats', eventId] as const,
}
