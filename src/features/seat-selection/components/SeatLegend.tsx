import { cn } from '@/lib/cn'

const legend: { label: string; swatch: string }[] = [
  { label: 'Available', swatch: 'border-slate-600 bg-slate-800' },
  {
    label: 'Selected',
    swatch: 'border-transparent bg-gradient-to-br from-cyan-400 to-indigo-500',
  },
  { label: 'Reserved', swatch: 'border-amber-500/50 bg-amber-500/15' },
  { label: 'Sold', swatch: 'border-rose-500/50 bg-rose-500/15' },
  { label: 'Unavailable', swatch: 'border-slate-800 bg-slate-900' },
]

export function SeatLegend({ className }: { className?: string }) {
  return (
    <ul
      aria-label="Seat status legend"
      className={cn('flex flex-wrap justify-center gap-4 text-xs text-slate-400', className)}
    >
      {legend.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <span
            className={cn('inline-block h-3 w-3 rounded border', item.swatch)}
            aria-hidden="true"
          />
          {item.label}
        </li>
      ))}
    </ul>
  )
}
