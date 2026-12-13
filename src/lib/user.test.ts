import { beforeEach, describe, expect, it } from 'vitest'

import { getUserId } from './user'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

describe('getUserId', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('generates a per-device UUID once and persists it', () => {
    const first = getUserId()

    expect(first).toMatch(UUID_RE)
    expect(getUserId()).toBe(first)
    expect(window.localStorage.getItem('ticket-booking:user-id')).toBe(first)
  })

  it('respects an id already stored in localStorage', () => {
    window.localStorage.setItem('ticket-booking:user-id', 'user-1')

    expect(getUserId()).toBe('user-1')
  })

  it('generates a different id for a fresh browser profile', () => {
    const first = getUserId()
    window.localStorage.clear()

    expect(getUserId()).not.toBe(first)
  })
})
