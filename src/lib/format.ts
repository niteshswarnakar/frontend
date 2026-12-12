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

/** Locale-aware date/time with an explicit timezone label for global users. */
export function formatDateTime(isoString: string): string {
  const date = new Date(isoString)
  return Number.isNaN(date.getTime()) ? isoString : dateTimeFormatter.format(date)
}
