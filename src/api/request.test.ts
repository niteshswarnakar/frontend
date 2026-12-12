import { describe, expect, it } from 'vitest'

import { ApiError, toErrorMessage } from './errors'
import { unwrap } from './request'

function successResult(body: unknown) {
  return {
    data: body,
    response: new Response(JSON.stringify(body), { status: 200 }),
  }
}

function errorResult(status: number, body: unknown) {
  return {
    data: undefined,
    response: new Response(JSON.stringify(body), { status }),
  }
}

describe('unwrap', () => {
  it('returns the payload from a successful envelope', async () => {
    const payload = { seats: [], tiers: [] }
    await expect(unwrap(successResult({ data: payload, error: false }))).resolves.toEqual(payload)
  })

  it('throws an ApiError carrying the server message', async () => {
    const result = errorResult(404, { message: 'event not found', error: true })

    await expect(unwrap(result)).rejects.toMatchObject({
      name: 'ApiError',
      message: 'event not found',
      status: 404,
    })
  })

  it('falls back to a status message when the body has none', async () => {
    await expect(unwrap(errorResult(500, {}))).rejects.toMatchObject({
      status: 500,
      message: 'Request failed with status 500',
    })
  })

  it('rejects a 200 response without an envelope', async () => {
    await expect(unwrap(successResult({ unexpected: true }))).rejects.toBeInstanceOf(ApiError)
  })
})

describe('toErrorMessage', () => {
  it('passes through ApiError messages', () => {
    expect(toErrorMessage(new ApiError('seat taken', 409))).toBe('seat taken')
  })

  it('translates network failures', () => {
    expect(toErrorMessage(new TypeError('Failed to fetch'))).toBe(
      'Could not reach the server. Check your connection and try again.',
    )
  })

  it('uses generic copy for unknown values', () => {
    expect(toErrorMessage(undefined)).toBe('Something went wrong. Please try again.')
    expect(toErrorMessage('boom')).toBe('Something went wrong. Please try again.')
  })
})
