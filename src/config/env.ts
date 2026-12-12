const DEFAULT_API_BASE_URL = 'http://localhost:8080/api/v1'

function readApiBaseUrl(): string {
  const raw = import.meta.env.VITE_API_BASE_URL ?? DEFAULT_API_BASE_URL
  try {
    new URL(raw)
  } catch {
    throw new Error(`Invalid VITE_API_BASE_URL: "${raw}"`)
  }
  return raw.replace(/\/+$/, '')
}

export const env = {
  apiBaseUrl: readApiBaseUrl(),
} as const
