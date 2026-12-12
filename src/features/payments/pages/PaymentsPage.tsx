import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'

export function PaymentsPage() {
  return (
    <div>
      <PageHeader title="Payments" description="Review payment status for your bookings." />
      <EmptyState
        title="No payments yet"
        description="Payment history will appear here once checkout is implemented."
      />
    </div>
  )
}
