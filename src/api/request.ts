import { ApiError } from './errors'

interface ApiResult {
  data?: unknown
  response: Response
}

async function errorFromResponse(response: Response): Promise<ApiError> {
  let message = `Request failed with status ${response.status}`
  try {
    const body: unknown = await response.json()
    if (typeof body === 'object' && body !== null && 'message' in body) {
      const serverMessage = (body as { message?: unknown }).message
      if (typeof serverMessage === 'string' && serverMessage.trim() !== '') {
        message = serverMessage
      }
    }
  } catch {
    // Non-JSON body — keep the status message.
  }
  return new ApiError(message, response.status)
}

/**
 * Unwraps the backend `{ data, error }` envelope, turning any non-2xx
 * response into a typed {@link ApiError}.
 */
export async function unwrap<T>(result: ApiResult): Promise<T> {
  const { data, response } = result

  if (!response.ok) throw await errorFromResponse(response)

  if (typeof data !== 'object' || data === null || !('data' in data)) {
    throw new ApiError('Unexpected response from server', response.status)
  }

  return (data as { data: T }).data
}
