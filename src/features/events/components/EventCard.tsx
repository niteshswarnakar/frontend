import { CalendarDays, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Badge } from '@/components/Badge'
import { cn } from '@/lib/cn'
import { formatDateTime } from '@/lib/format'
import { paths } from '@/routes/paths'

import type { EventDetail } from '@/types'

import { TierAvailabilityList } from './TierAvailabilityList'

interface EventCardProps {
  event: EventDetail
  className?: string
}

export function EventCard({ event, className }: EventCardProps) {
  const soldOut = event.totals.available === 0

  return (
    <li
      className={cn(
        'relative flex flex-col rounded-xl border border-slate-800 bg-slate-900/60 p-5 transition-colors hover:border-slate-600',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-semibold text-white">
          <Link
            to={paths.eventDetail(event.id)}
            className="hover:text-indigo-300 after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-indigo-400"
          >
            {event.name}
          </Link>
        </h2>
        <Badge tone={event.status === 'PUBLISHED' ? 'success' : 'danger'}>
          {event.status.toLowerCase()}
        </Badge>
      </div>

      <p className="mt-3 flex items-center gap-2 text-sm text-slate-400">
        <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
        {event.venue}
      </p>
      <p className="mt-1 flex items-center gap-2 text-sm text-slate-400">
        <CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />
        <time dateTime={event.starts_at}>{formatDateTime(event.starts_at)}</time>
      </p>

      <TierAvailabilityList tiers={event.ticket_tiers} className="mt-5" />

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-800 pt-4">
        <span className="text-xs whitespace-nowrap text-slate-500">
          {event.totals.available} of {event.totals.total} seats available
        </span>
        <span className="relative z-10 flex items-center gap-3 text-sm font-medium whitespace-nowrap">
          <Link to={paths.eventDetail(event.id)} className="text-slate-300 hover:text-white">
            Details →
          </Link>
          {!soldOut && (
            <Link
              to={paths.seatSelection(event.id)}
              className="text-indigo-400 hover:text-indigo-300"
            >
              Select seats →
            </Link>
          )}
        </span>
      </div>
    </li>
  )
}
