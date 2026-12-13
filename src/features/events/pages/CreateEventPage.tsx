import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

import { Button } from '@/components/Button'
import { Input } from '@/components/Input'
import { PageHeader } from '@/components/PageHeader'
import { useApiError } from '@/hooks/useApiError'
import { formatUsd } from '@/lib/format'
import { paths } from '@/routes/paths'

import { useCreateEvent } from '../hooks'

import type { CreateEventInput, TicketTierName } from '@/types'

/** Tier prices are fixed server-side; shown here so organizers know what fans pay. */
const TIER_OPTIONS: { name: TicketTierName; label: string; priceDollars: number }[] = [
  { name: 'vip', label: 'VIP', priceDollars: 100 },
  { name: 'front-row', label: 'Front Row', priceDollars: 50 },
  { name: 'ga', label: 'GA', priceDollars: 10 },
]

type SeatCounts = Record<TicketTierName, string>

interface FormErrors {
  name?: string
  venue?: string
  startsAt?: string
  tiers?: string
}

export function CreateEventPage() {
  const navigate = useNavigate()
  const createEvent = useCreateEvent()
  const serverErrorMessage = useApiError(createEvent.error)

  const [name, setName] = useState('')
  const [venue, setVenue] = useState('')
  const [startsAt, setStartsAt] = useState('')
  const [seatCounts, setSeatCounts] = useState<SeatCounts>({ vip: '0', 'front-row': '0', ga: '0' })
  const [errors, setErrors] = useState<FormErrors>({})

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()

    const nextErrors: FormErrors = {}
    if (name.trim() === '') nextErrors.name = 'Event name is required.'
    if (venue.trim() === '') nextErrors.venue = 'Venue is required.'

    const startsAtDate = startsAt ? new Date(startsAt) : null
    if (!startsAtDate || Number.isNaN(startsAtDate.getTime())) {
      nextErrors.startsAt = 'Start date and time are required.'
    } else if (startsAtDate.getTime() <= Date.now()) {
      nextErrors.startsAt = 'Pick a future start date and time.'
    }

    const ticketTiers = TIER_OPTIONS.map((tier) => ({
      name: tier.name,
      seat_count: Number(seatCounts[tier.name]),
    }))
    const hasInvalidCount = ticketTiers.some(
      (tier) => !Number.isInteger(tier.seat_count) || tier.seat_count < 0,
    )
    if (hasInvalidCount) {
      nextErrors.tiers = 'Seat counts must be whole numbers of 0 or more.'
    } else if (!ticketTiers.some((tier) => tier.seat_count > 0)) {
      nextErrors.tiers = 'Add at least one ticket tier with seats.'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const input: CreateEventInput = {
      name: name.trim(),
      venue: venue.trim(),
      starts_at: (startsAtDate as Date).toISOString(),
      ticket_tiers: ticketTiers.filter((tier) => tier.seat_count > 0),
    }

    createEvent.mutate(input, {
      onSuccess: (created) => {
        void navigate(paths.eventDetail(created.id))
      },
    })
  }

  return (
    <div>
      <Link
        to={paths.events}
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        All events
      </Link>

      <PageHeader
        title="Create event"
        description="Publish a concert with ticket tiers. Seats are generated per tier; prices are fixed (VIP $100, Front Row $50, GA $10)."
      />

      {serverErrorMessage && (
        <p
          role="alert"
          className="mb-6 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
        >
          {serverErrorMessage}
        </p>
      )}

      <form onSubmit={handleSubmit} noValidate className="max-w-xl space-y-5">
        <Input
          label="Event name"
          placeholder="Neon Nights"
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={errors.name}
        />
        <Input
          label="Venue"
          placeholder="City Arena"
          value={venue}
          onChange={(event) => setVenue(event.target.value)}
          error={errors.venue}
        />
        <Input
          label="Start date and time"
          type="datetime-local"
          value={startsAt}
          onChange={(event) => setStartsAt(event.target.value)}
          error={errors.startsAt}
        />

        <fieldset>
          <legend className="text-sm font-medium text-slate-300">Ticket tiers</legend>
          <p className="mt-1 text-sm text-slate-500">
            How many seats to generate per tier. Leave a tier at 0 to skip it.
          </p>
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            {TIER_OPTIONS.map((tier) => (
              <div key={tier.name} className="flex flex-col gap-1.5">
                <Input
                  label={`${tier.label} seats`}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  value={seatCounts[tier.name]}
                  onChange={(event) =>
                    setSeatCounts((previous) => ({
                      ...previous,
                      [tier.name]: event.target.value,
                    }))
                  }
                />
                <span className="text-xs text-slate-500">
                  {formatUsd(tier.priceDollars)} per seat
                </span>
              </div>
            ))}
          </div>
          {errors.tiers && (
            <p role="alert" className="mt-2 text-xs text-rose-400">
              {errors.tiers}
            </p>
          )}
        </fieldset>

        <div className="flex items-center gap-3 pt-2">
          <Button type="submit" size="lg" loading={createEvent.isPending}>
            {createEvent.isPending ? 'Creating…' : 'Create event'}
          </Button>
          <Link to={paths.events} className="text-sm text-slate-400 hover:text-white">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  )
}
