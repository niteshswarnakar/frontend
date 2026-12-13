const USER_ID_STORAGE_KEY = 'ticket-booking:user-id'

let memoryUserId: string | null = null

export function getUserId(): string {
  try {
    const stored = window.localStorage.getItem(USER_ID_STORAGE_KEY)
    if (stored) return stored
    const generated = crypto.randomUUID()
    memoryUserId = generated
    try {
      window.localStorage.setItem(USER_ID_STORAGE_KEY, generated)
    } catch {
      // Storage unavailable: keep using the in-memory id for this session.
    }
    return generated
  } catch {
    memoryUserId ??= crypto.randomUUID()
    return memoryUserId
  }
}

export function newIdempotencyKey(): string {
  return crypto.randomUUID()
}
