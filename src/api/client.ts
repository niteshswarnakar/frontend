import createClient from 'openapi-fetch'

import { env } from '@/config/env'

import type { paths } from './schema'

/**
 * Typed API client generated from the backend OpenAPI contract.
 * Regenerate types with `npm run api:generate`.
 */
export const api = createClient<paths>({ baseUrl: env.apiBaseUrl })
