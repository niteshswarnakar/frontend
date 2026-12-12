import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import type { EventTierDetail, Seat } from '@/types'

import { groupSeatsByTier } from '../lib/groupSeatsByTier'
import { SeatMap } from './SeatMap'

const vipTier: EventTierDetail = {
  id: 't-vip',
  name: 'vip',
  display_name: 'VIP',
  price_dollar: 100,
  availability: { total: 2, available: 1, reserved: 0, sold: 1, unavailable: 0 },
}

const gaTier: EventTierDetail = {
  id: 't-ga',
  name: 'ga',
  display_name: 'GA',
  price_dollar: 10,
  availability: { total: 3, available: 2, reserved: 1, sold: 0, unavailable: 0 },
}

const seats: Seat[] = [
  { id: 's-vip-1', label: 'VIP-1', tier: 'vip', seat_number: 1, status: 'AVAILABLE' },
  { id: 's-vip-2', label: 'VIP-2', tier: 'vip', seat_number: 2, status: 'SOLD' },
  { id: 's-ga-1', label: 'GA-1', tier: 'ga', seat_number: 1, status: 'AVAILABLE' },
  { id: 's-ga-2', label: 'GA-2', tier: 'ga', seat_number: 2, status: 'AVAILABLE' },
  { id: 's-ga-3', label: 'GA-3', tier: 'ga', seat_number: 3, status: 'RESERVED' },
]

describe('groupSeatsByTier', () => {
  it('groups seats by tier preserving API order', () => {
    const grouped = groupSeatsByTier(seats)

    expect(grouped.get('vip')?.map((seat) => seat.id)).toEqual(['s-vip-1', 's-vip-2'])
    expect(grouped.get('ga')?.map((seat) => seat.id)).toEqual(['s-ga-1', 's-ga-2', 's-ga-3'])
  })
})

describe('SeatMap', () => {
  it('renders one labelled grid per tier with availability counts', () => {
    render(<SeatMap tiers={[vipTier, gaTier]} seats={seats} selectedIds={[]} onToggle={vi.fn()} />)

    expect(screen.getByRole('region', { name: 'VIP seats' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'GA seats' })).toBeInTheDocument()
    expect(screen.getByText('1/2 available')).toBeInTheDocument()
    expect(screen.getByText('2/3 available')).toBeInTheDocument()
  })

  it('disables non-available seats and marks selected seats with aria-pressed', () => {
    render(
      <SeatMap
        tiers={[vipTier, gaTier]}
        seats={seats}
        selectedIds={['s-ga-1']}
        onToggle={vi.fn()}
      />,
    )

    expect(screen.getByRole('button', { name: 'Seat VIP-2, VIP, sold' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Seat GA-3, GA, reserved' })).toBeDisabled()

    const selected = screen.getByRole('button', { name: 'Seat GA-1, GA, available, selected' })
    expect(selected).toHaveAttribute('aria-pressed', 'true')

    const unselected = screen.getByRole('button', { name: 'Seat GA-2, GA, available' })
    expect(unselected).toHaveAttribute('aria-pressed', 'false')
  })

  it('calls onToggle only for available seats', async () => {
    const onToggle = vi.fn()
    render(<SeatMap tiers={[vipTier, gaTier]} seats={seats} selectedIds={[]} onToggle={onToggle} />)

    await userEvent.click(screen.getByRole('button', { name: 'Seat VIP-1, VIP, available' }))
    expect(onToggle).toHaveBeenCalledTimes(1)
    expect(onToggle).toHaveBeenCalledWith('s-vip-1')

    await userEvent.click(screen.getByRole('button', { name: 'Seat VIP-2, VIP, sold' }))
    expect(onToggle).toHaveBeenCalledTimes(1)
  })

  it('shows an empty note for a tier with no seats', () => {
    const emptyTier: EventTierDetail = {
      ...gaTier,
      id: 't-fr',
      name: 'front-row',
      display_name: 'Front Row',
      price_dollar: 50,
      availability: { total: 0, available: 0, reserved: 0, sold: 0, unavailable: 0 },
    }

    render(<SeatMap tiers={[emptyTier]} seats={[]} selectedIds={[]} onToggle={vi.fn()} />)

    expect(screen.getByText('No seats in this tier.')).toBeInTheDocument()
    expect(screen.getByText('No seats')).toBeInTheDocument()
  })
})
