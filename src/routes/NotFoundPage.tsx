import { Link } from 'react-router-dom'

import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { paths } from '@/routes/paths'

export function NotFoundPage() {
  return (
    <div>
      <PageHeader title="Page not found" />
      <EmptyState
        title="We couldn't find that page"
        description="The link may be outdated, or the page may have moved."
        action={
          <Link
            to={paths.events}
            className="text-sm font-medium text-indigo-400 hover:text-indigo-300"
          >
            Back to events
          </Link>
        }
      />
    </div>
  )
}
