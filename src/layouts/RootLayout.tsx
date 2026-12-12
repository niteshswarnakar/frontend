import { Ticket } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'

import { cn } from '@/lib/cn'
import { paths } from '@/routes/paths'

const navItems = [
  { label: 'Events', to: paths.events },
  { label: 'Bookings', to: paths.bookings },
  { label: 'Payments', to: paths.payments },
]

export function RootLayout() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <NavLink
            to={paths.events}
            className="flex items-center gap-2 font-semibold tracking-tight text-white"
          >
            <Ticket className="h-5 w-5 text-indigo-400" aria-hidden="true" />
            Ticket Booking
          </NavLink>

          <nav aria-label="Main">
            <ul className="flex items-center gap-1">
              {navItems.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      cn(
                        'rounded-lg px-3 py-1.5 text-sm font-medium transition',
                        isActive
                          ? 'bg-slate-800 text-white'
                          : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200',
                      )
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}
