const USER_ID_STORAGE_KEY = 'ticket-booking:user-id'
const DEFAULT_USER_ID = 'user-1'

export function getUserId(): string {
  const fromEnv = import.meta.env.VITE_USER_ID?.trim()
  if (fromEnv) return fromEnv

  try {
    const stored = window.localStorage.getItem(USER_ID_STORAGE_KEY)
    if (stored) return stored
    window.localStorage.setItem(USER_ID_STORAGE_KEY, DEFAULT_USER_ID)
    return DEFAULT_USER_ID
  } catch {
    return DEFAULT_USER_ID
  }
}

/** Client-generated key making booking creation retry-safe (server dedupes on it). */
export function newIdempotencyKey(): string {
  return crypto.randomUUID()
}
