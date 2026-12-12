import { cn } from '@/lib/cn'
import { formatUsd } from '@/lib/format'

import type { EventTierDetail } from '@/types'

interface TierAvailabilityListProps {
  tiers: EventTierDetail[]
  /** `compact` = one line per tier (event cards); `full` = bar + sold/reserved counts (detail page). */
  variant?: 'compact' | 'full'
  className?: string
}

function availabilityPercent(tier: EventTierDetail): number {
  const { total, available } = tier.availability
  return total === 0 ? 0 : Math.round((available / total) * 100)
}

export function TierAvailabilityList({
  tiers,
  variant = 'compact',
  className,
}: TierAvailabilityListProps) {
  if (tiers.length === 0) {
    return <p className={cn('text-sm text-slate-500', className)}>No ticket tiers yet.</p>
  }

  if (variant === 'compact') {
    return (
      <ul className={cn('flex flex-col gap-1.5', className)}>
        {tiers.map((tier) => (
          <li key={tier.id} className="flex items-baseline justify-between gap-3 text-sm">
            <span className="font-medium text-slate-300">
              {tier.display_name}
              <span className="ml-2 font-normal text-slate-500">
                {formatUsd(tier.price_dollar)}
              </span>
            </span>
            <span className="text-xs whitespace-nowrap text-slate-400">
              {tier.availability.available}/{tier.availability.total} available
            </span>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <ul className={cn('flex flex-col gap-4', className)}>
      {tiers.map((tier) => {
        const { available, total, reserved, sold } = tier.availability
        const percent = availabilityPercent(tier)
        const soldOut = available === 0

        return (
          <li
            key={tier.id}
            className="rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3"
          >
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-semibold text-slate-100">
                {tier.display_name}
                <span className="ml-2 text-sm font-normal text-slate-400">
                  {formatUsd(tier.price_dollar)}
                </span>
              </span>
              <span
                className={cn(
                  'text-xs font-medium',
                  soldOut ? 'text-rose-400' : 'text-emerald-400',
                )}
              >
                {soldOut ? 'Sold out' : `${available} available`}
              </span>
            </div>

            <div
              className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800"
              role="progressbar"
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${tier.display_name}: ${available} of ${total} seats available`}
            >
              <div
                className={cn('h-full rounded-full', soldOut ? 'bg-rose-500' : 'bg-emerald-500')}
                style={{ width: `${percent}%` }}
              />
            </div>

            <p className="mt-2 text-xs text-slate-500">
              {available} available · {reserved} reserved · {sold} sold · {total} total
            </p>
          </li>
        )
      })}
    </ul>
  )
}
