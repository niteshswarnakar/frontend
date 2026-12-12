import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'

export function BookingsPage() {
  return (
    <div>
      <PageHeader title="Bookings" description="Track your reserved and confirmed bookings." />
      <EmptyState
        title="No bookings yet"
        description="Your bookings will appear here once the booking API is wired up."
      />
    </div>
  )
}
