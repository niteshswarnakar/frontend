import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { seatSelectionKeys } from '@/features/seat-selection/keys'

import {
  addSeatToBooking,
  createBooking,
  fetchBooking,
  payBooking,
  removeSeatFromBooking,
} from './api'
import { bookingKeys } from './keys'
import { forgetBookingId, rememberBookingId } from './storage'

import type { Booking } from '@/types'
import type { CreateBookingInput } from './api'
import type { QueryClient } from '@tanstack/react-query'

/** While a hold is live it can expire server-side; poll until it settles. */
const PENDING_BOOKING_POLL_MS = 5_000

function cacheBooking(queryClient: QueryClient, booking: Booking) {
  queryClient.setQueryData(bookingKeys.detail(booking.id), booking)
  void queryClient.invalidateQueries({ queryKey: bookingKeys.list() })
  // Seat availability changed server-side; refresh any seat map on screen.
  void queryClient.invalidateQueries({ queryKey: seatSelectionKeys.all })
}

export function useBooking(bookingId: string | undefined) {
  return useQuery({
    queryKey: bookingKeys.detail(bookingId ?? ''),
    queryFn: () => {
      if (!bookingId) return Promise.reject(new Error('Booking id is required'))
      return fetchBooking(bookingId)
    },
    enabled: Boolean(bookingId),
    refetchInterval: (query) =>
      query.state.data?.status === 'PENDING_PAYMENT' ? PENDING_BOOKING_POLL_MS : false,
  })
}

export function useCreateBooking() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateBookingInput) => createBooking(input),
    onSuccess: (booking: Booking) => {
      rememberBookingId(booking.id)
      cacheBooking(queryClient, booking)
    },
  })
}

export function useAddBookingSeat() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ bookingId, seatId }: { bookingId: string; seatId: string }) =>
      addSeatToBooking(bookingId, seatId),
    onSuccess: (booking: Booking) => {
      rememberBookingId(booking.id)
      cacheBooking(queryClient, booking)
    },
  })
}

export function useRemoveBookingSeat() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ bookingId, seatId }: { bookingId: string; seatId: string }) =>
      removeSeatFromBooking(bookingId, seatId),
    onSuccess: (booking: Booking) => {
      if (booking.seats.length === 0) {
        // Last seat removed: the booking row is deleted server-side.
        forgetBookingId(booking.id)
        queryClient.removeQueries({ queryKey: bookingKeys.detail(booking.id) })
        void queryClient.invalidateQueries({ queryKey: bookingKeys.list() })
        void queryClient.invalidateQueries({ queryKey: seatSelectionKeys.all })
        return
      }
      cacheBooking(queryClient, booking)
    },
  })
}

export function usePayBooking() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ bookingId, cardLastFour }: { bookingId: string; cardLastFour: string }) =>
      payBooking(bookingId, cardLastFour),
    onSuccess: (booking: Booking) => {
      cacheBooking(queryClient, booking)
    },
  })
}
