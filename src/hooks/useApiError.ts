import { useMemo } from 'react'

import { toErrorMessage } from '@/api/errors'

/** Normalizes any thrown/query error into a user-safe message. */
export function useApiError(error: unknown): string | null {
  return useMemo(() => (error ? toErrorMessage(error) : null), [error])
}
