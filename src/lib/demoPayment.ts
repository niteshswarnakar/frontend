/** Demo success code: submitted to the backend, which confirms the booking. */
export const DEMO_SUCCESS_CODE = '4242'

/** Example failure code shown in the helper text (`0000` is just one of any non-`4242` codes). */
export const DEMO_FAILURE_CODE = '0000'

/** Validation error for a demo payment code, or `null` when it is exactly 4 digits. */
export function validateDemoPaymentCode(value: string): string | null {
  if (!value) return 'Enter your demo payment code.'
  if (!/^\d{4}$/.test(value)) return 'Enter exactly 4 digits.'
  return null
}

/** Only `4242` succeeds; it is submitted to the backend, which confirms the booking. */
export function isDemoSuccessCode(value: string): boolean {
  return value === DEMO_SUCCESS_CODE
}

/**
 * Any valid 4-digit code other than `4242` fails. (Malformed input is a
 * validation error, not a payment failure — see `validateDemoPaymentCode`.)
 */
export function isDemoPaymentFailure(value: string): boolean {
  return /^\d{4}$/.test(value) && !isDemoSuccessCode(value)
}
