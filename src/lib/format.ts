const usdFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

const dateTimeFormatter = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZoneName: 'short',
})

/** Single-currency (USD) display, per assignment: global users, USD prices. */
export function formatUsd(amountDollars: number): string {
  return usdFormatter.format(amountDollars)
}

/** Formats a remaining duration as `M:SS` (e.g. `5:32`); non-positive values read `0:00`. */
export function formatRemaining(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

/** Locale-aware date/time with an explicit timezone label for global users. */
export function formatDateTime(isoString: string): string {
  const date = new Date(isoString)
  return Number.isNaN(date.getTime()) ? isoString : dateTimeFormatter.format(date)
}
