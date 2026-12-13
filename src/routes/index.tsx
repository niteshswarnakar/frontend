import { createBrowserRouter, Navigate } from 'react-router-dom'

import { BookingDetailPage } from '@/features/bookings/pages/BookingDetailPage'
import { BookingsPage } from '@/features/bookings/pages/BookingsPage'
import { CreateEventPage } from '@/features/events/pages/CreateEventPage'
import { EventDetailPage } from '@/features/events/pages/EventDetailPage'
import { EventsPage } from '@/features/events/pages/EventsPage'
import { PaymentsPage } from '@/features/payments/pages/PaymentsPage'
import { SeatSelectionPage } from '@/features/seat-selection/pages/SeatSelectionPage'
import { RootLayout } from '@/layouts/RootLayout'

import { NotFoundPage } from './NotFoundPage'
import { paths } from './paths'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    children: [
      { index: true, element: <Navigate to={paths.events} replace /> },
      { path: 'events', element: <EventsPage /> },
      { path: 'events/new', element: <CreateEventPage /> },
      { path: 'events/:eventId', element: <EventDetailPage /> },
      { path: 'events/:eventId/seats', element: <SeatSelectionPage /> },
      { path: 'bookings', element: <BookingsPage /> },
      { path: 'bookings/:bookingId', element: <BookingDetailPage /> },
      { path: 'payments', element: <PaymentsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
