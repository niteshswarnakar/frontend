import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { LoadingState } from '@/components/LoadingState'
import { PageHeader } from '@/components/PageHeader'
import { useApiError } from '@/hooks/useApiError'

import { EventCard } from '../components/EventCard'
import { useEvents } from '../hooks'

export function EventsPage() {
  const eventsQuery = useEvents()
  const errorMessage = useApiError(eventsQuery.error)

  return (
    <div>
      <PageHeader title="Events" description="Browse published concerts and pick your seats." />

      {eventsQuery.isPending && <LoadingState message="Loading events…" />}

      {eventsQuery.isError && errorMessage && (
        <ErrorState
          message={errorMessage}
          onRetry={() => {
            void eventsQuery.refetch()
          }}
        />
      )}

      {eventsQuery.isSuccess && eventsQuery.data.length === 0 && (
        <EmptyState
          title="No events published yet"
          description="Published concerts will show up here as soon as they are available."
        />
      )}

      {eventsQuery.isSuccess && eventsQuery.data.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {eventsQuery.data.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </ul>
      )}
    </div>
  )
}
