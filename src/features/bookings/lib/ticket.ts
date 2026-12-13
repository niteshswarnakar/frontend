import type { TicketTierName } from '@/types'

const TIER_LABELS: Record<TicketTierName, string> = {
  vip: 'VIP',
  'front-row': 'Front Row',
  ga: 'GA',
}

export function tierDisplayName(tier: TicketTierName): string {
  return TIER_LABELS[tier]
}

export function barcodeBarWidths(reference: string): number[] {
  const bits = [...reference]
    .map((char) => char.charCodeAt(0).toString(2).padStart(8, '0'))
    .join('')
    .slice(0, 48)
  const widths = bits.split('').map((bit) => (bit === '1' ? 2 : 1))
  return [3, ...widths, 3]
}
