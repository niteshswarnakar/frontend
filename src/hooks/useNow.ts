import { useEffect, useState } from 'react'

/** Ticking clock for countdowns; only advances while `enabled`. */
export function useNow(intervalMs: number, enabled: boolean): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!enabled) return
    const immediate = window.setTimeout(() => setNow(Date.now()), 0)
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs)
    return () => {
      window.clearTimeout(immediate)
      window.clearInterval(timer)
    }
  }, [intervalMs, enabled])

  return now
}
