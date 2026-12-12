export const eventKeys = {
  all: ['events'] as const,
  list: () => ['events', 'list'] as const,
  detail: (eventId: string) => ['events', 'detail', eventId] as const,
}
