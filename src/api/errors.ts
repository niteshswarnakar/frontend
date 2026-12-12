export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function toErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  if (error instanceof TypeError) {
    return 'Could not reach the server. Check your connection and try again.'
  }
  if (error instanceof Error && error.message.trim() !== '') return error.message
  return 'Something went wrong. Please try again.'
}
