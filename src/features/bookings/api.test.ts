import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  addSeatToBooking,
  createBooking,
  fetchBooking,
  payBooking,
  removeSeatFromBooking,
} from './api'

const postMock = vi.hoisted(() => vi.fn())
const getMock = vi.hoisted(() => vi.fn())
const deleteMock = vi.hoisted(() => vi.fn())

vi.mock('@/api/client', () => ({
  api: { POST: postMock, GET: getMock, DELETE: deleteMock },
}))

vi.mock('@/lib/user', () => ({
  getUserId: () => 'user-123',
  newIdempotencyKey: () => 'unused-in-this-module',
}))

const booking = {
  id: 'b1',
  booking_reference: 'BK-TEST',
  event_id: 'e1',
  user_id: 'user-123',
  status: 'PENDING_PAYMENT',
  total_amount_dollar: 20,
  expires_at: '2026-07-01T20:06:00Z',
  seats: [],
  payments: [],
}

function envelopeResult(payload: unknown) {
  return {
    data: { data: payload, error: false },
    response: new Response(JSON.stringify({ data: payload, error: false }), { status: 200 }),
  }
}

describe('bookings api', () => {
  beforeEach(() => {
    postMock.mockReset()
    getMock.mockReset()
    deleteMock.mockReset()
  })

  it('createBooking sends X-User-ID + Idempotency-Key headers and the seat payload', async () => {
    postMock.mockResolvedValue(envelopeResult(booking))

    await expect(
      createBooking({ eventId: 'e1', seatIds: ['s1', 's2'], idempotencyKey: 'idem-1' }),
    ).resolves.toEqual(booking)

    expect(postMock).toHaveBeenCalledWith('/bookings', {
      params: {
        header: {
          'X-User-ID': 'user-123',
          'Idempotency-Key': 'idem-1',
        },
      },
      body: { event_id: 'e1', seat_ids: ['s1', 's2'] },
    })
  })

  it('fetchBooking unwraps the booking envelope and sends X-User-ID', async () => {
    getMock.mockResolvedValue(envelopeResult(booking))

    await expect(fetchBooking('b1')).resolves.toEqual(booking)
    expect(getMock).toHaveBeenCalledWith('/bookings/{id}', {
      params: {
        path: { id: 'b1' },
        header: { 'X-User-ID': 'user-123' },
      },
    })
  })

  it('addSeatToBooking posts seat_id with the X-User-ID owner header', async () => {
    postMock.mockResolvedValue(envelopeResult(booking))

    await addSeatToBooking('b1', 's9')

    expect(postMock).toHaveBeenCalledWith('/bookings/{id}/seats', {
      params: {
        path: { id: 'b1' },
        header: { 'X-User-ID': 'user-123' },
      },
      body: { seat_id: 's9' },
    })
  })

  it('removeSeatFromBooking deletes the seat with the X-User-ID owner header', async () => {
    deleteMock.mockResolvedValue(envelopeResult({ ...booking, seats: [] }))

    await removeSeatFromBooking('b1', 's9')

    expect(deleteMock).toHaveBeenCalledWith('/bookings/{id}/seats/{seatId}', {
      params: {
        path: { id: 'b1', seatId: 's9' },
        header: { 'X-User-ID': 'user-123' },
      },
    })
  })

  it('payBooking posts card_last_four to the pay endpoint', async () => {
    postMock.mockResolvedValue(envelopeResult({ ...booking, status: 'CONFIRMED' }))

    await payBooking('b1', '4242')

    expect(postMock).toHaveBeenCalledWith('/bookings/{id}/pay', {
      params: {
        path: { id: 'b1' },
        header: { 'X-User-ID': 'user-123' },
      },
      body: { card_last_four: '4242' },
    })
  })
})
