import { describe, expect, it } from 'vitest'

import {
  DEMO_FAILURE_CODE,
  DEMO_SUCCESS_CODE,
  isDemoPaymentFailure,
  isDemoSuccessCode,
  validateDemoPaymentCode,
} from './demoPayment'

describe('demoPayment', () => {
  it('rejects empty and non-4-digit codes, accepts 4242 and 0000', () => {
    expect(validateDemoPaymentCode('')).toBe('Enter your demo payment code.')
    expect(validateDemoPaymentCode('12')).toBe('Enter exactly 4 digits.')
    expect(validateDemoPaymentCode('42424')).toBe('Enter exactly 4 digits.')
    expect(validateDemoPaymentCode('42a2')).toBe('Enter exactly 4 digits.')
    expect(validateDemoPaymentCode(DEMO_SUCCESS_CODE)).toBeNull()
    expect(validateDemoPaymentCode(DEMO_FAILURE_CODE)).toBeNull()
  })

  it('only 4242 succeeds; every other 4-digit code fails', () => {
    expect(isDemoSuccessCode('4242')).toBe(true)
    expect(isDemoSuccessCode('0000')).toBe(false)
    expect(isDemoSuccessCode('1234')).toBe(false)

    expect(isDemoPaymentFailure('4242')).toBe(false)
    expect(isDemoPaymentFailure('0000')).toBe(true)
    expect(isDemoPaymentFailure('1234')).toBe(true)
    expect(isDemoPaymentFailure('9999')).toBe(true)
    // Malformed input is validation, not a payment failure.
    expect(isDemoPaymentFailure('12')).toBe(false)
    expect(isDemoPaymentFailure('')).toBe(false)
  })
})
