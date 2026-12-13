import { jsPDF } from 'jspdf'

import { formatDateTime, formatUsd } from '@/lib/format'

import { barcodeBarWidths, tierDisplayName } from './ticket'

import type { Booking, EventDetail } from '@/types'

const INDIGO: [number, number, number] = [129, 140, 248]
const WHITE: [number, number, number] = [255, 255, 255]
const SLATE_300: [number, number, number] = [203, 213, 225]
const SLATE_400: [number, number, number] = [148, 163, 184]
const SLATE_500: [number, number, number] = [100, 116, 139]

function truncate(text: string, maxLength: number): string {
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text
}

export function generateTicketPdf(booking: Booking, event: EventDetail | null): string {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })

  const x = 18
  const y = 58
  const width = 261
  const height = 96
  const stubX = x + 190
  const pad = 8

  // Ticket body
  doc.setFillColor(30, 41, 59)
  doc.setDrawColor(71, 85, 105)
  doc.setLineWidth(0.4)
  doc.roundedRect(x, y, width, height, 4, 4, 'FD')

  // Header: label + event name + venue/date
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.setTextColor(...INDIGO)
  doc.text('TICKET', x + pad, y + 10)
  doc.setTextColor(...WHITE)
  doc.setFontSize(20)
  doc.text(truncate(event?.name ?? 'Your event', 42), x + pad, y + 21)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  doc.setTextColor(...SLATE_300)
  doc.text(truncate(event?.venue ?? 'Venue to be confirmed', 60), x + pad, y + 29)
  doc.text(event ? formatDateTime(event.starts_at) : 'Date to be confirmed', x + pad, y + 35)

  // Seat rows: label + tier on the left, price on the right
  let rowY = y + 45
  doc.setFontSize(12)
  for (const seat of booking.seats) {
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(...WHITE)
    doc.text(seat.label, x + pad, rowY)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(...SLATE_400)
    doc.text(tierDisplayName(seat.tier), x + pad + 22, rowY)
    doc.text(formatUsd(seat.price_dollar), stubX - pad, rowY, { align: 'right' })
    rowY += 7
  }

  // Total + payment reference
  const payment = booking.payments[0]
  doc.setFontSize(11)
  doc.setTextColor(...SLATE_400)
  const summary = `${booking.seats.length} seat(s)${payment?.transaction_reference ? ` · Txn ${payment.transaction_reference}` : ''}`
  doc.text(summary, x + pad, y + height - 8)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  doc.setTextColor(...WHITE)
  doc.text(formatUsd(booking.total_amount_dollar), stubX - pad, y + height - 8, {
    align: 'right',
  })

  // Perforation
  doc.setDrawColor(100, 116, 139)
  doc.setLineWidth(0.4)
  doc.setLineDashPattern([2, 2], 0)
  doc.line(stubX, y + 2, stubX, y + height - 2)
  doc.setLineDashPattern([], 0)

  // Stub: barcode, reference, total
  const stubCenterX = stubX + (x + width - stubX) / 2
  const bars = barcodeBarWidths(booking.booking_reference)
  const gap = 0.7
  const barHeight = 18
  const totalBarWidth =
    bars.reduce((sum, barWidth) => sum + barWidth * 0.55, 0) + gap * (bars.length - 1)
  let barX = stubCenterX - totalBarWidth / 2
  doc.setFillColor(...WHITE)
  for (const barWidth of bars) {
    const w = barWidth * 0.55
    doc.rect(barX, y + 22, w, barHeight, 'F')
    barX += w + gap
  }

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(...SLATE_300)
  doc.text(booking.booking_reference, stubCenterX, y + 48, { align: 'center' })
  doc.setFontSize(16)
  doc.setTextColor(...WHITE)
  doc.text(formatUsd(booking.total_amount_dollar), stubCenterX, y + 58, { align: 'center' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(...SLATE_500)
  doc.text('Present this reference at entry', stubCenterX, y + 65, { align: 'center' })

  doc.setFontSize(9)
  doc.text(
    'Simulated booking — seats are confirmed once payment succeeds.',
    148.5,
    y + height + 10,
    { align: 'center' },
  )

  const filename = `${booking.booking_reference}-ticket.pdf`
  doc.save(filename)
  return filename
}
