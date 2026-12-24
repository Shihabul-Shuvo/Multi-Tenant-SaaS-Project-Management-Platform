import { getTokens, setTokens } from './tokens'
import type { Tokens } from './types'

export type Params = Record<string, string | number | string[]>

interface ErrorBody {
  code: string
  message: string
  fields?: Record<string, string[]>
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly fields: Record<string, string[]>

  constructor(status: number, body: ErrorBody) {
    super(body.message)
    this.status = status
    this.code = body.code
    this.fields = body.fields ?? {}
  }
}

export const api = {
  get: <T>(path: string, params?: Params) => request<T>('GET', withParams(path, params)),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
  delete: (path: string) => request<void>('DELETE', path),
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const tokens = getTokens()
  let response = await send(method, path, body)

  if (response.status === 401 && tokens) {
    await refreshTokens(tokens)
    response = await send(method, path, body)
  }
  if (!response.ok) {
    throw await toApiError(response)
  }
  return (response.status === 204 ? undefined : await response.json()) as T
}

let refreshInProgress: Promise<void> | null = null

/**
 * The server rotates refresh tokens and rejects a used one. Requests that fail
 * together therefore have to share a single refresh.
 */
function refreshTokens(rejected: Tokens): Promise<void> {
  if (getTokens()?.access !== rejected.access) {
    return Promise.resolve() // someone else already replaced or cleared them
  }
  refreshInProgress ??= requestNewTokens(rejected).finally(() => {
    refreshInProgress = null
  })
  return refreshInProgress
}

async function requestNewTokens({ access, refresh }: Tokens) {
  const response = await send('POST', '/auth/refresh/', { refresh })
  if (response.ok) {
    setTokens((await response.json()) as Tokens)
    return
  }
  // Another tab may have used the same refresh token first. Keep what it stored.
  if (response.status === 401 && getTokens()?.access === access) {
    setTokens(null)
  }
  if (response.status !== 401) {
    throw await toApiError(response)
  }
}

async function send(method: string, path: string, body?: unknown): Promise<Response> {
  const headers = new Headers()
  const access = getTokens()?.access
  if (access) headers.set('Authorization', `Bearer ${access}`)
  if (body !== undefined) headers.set('Content-Type', 'application/json')

  try {
    return await fetch(`/api/v1${path}`, { method, headers, body: JSON.stringify(body) })
  } catch {
    throw new ApiError(0, {
      code: 'network_error',
      message: 'Could not reach the server. Check your connection and try again.',
    })
  }
}

async function toApiError(response: Response) {
  const body = (await response.json().catch(() => null)) as ErrorBody | null
  return new ApiError(
    response.status,
    body ?? { code: 'server_error', message: 'Something went wrong on the server. Try again.' },
  )
}

function withParams(path: string, params: Params = {}) {
  const query = new URLSearchParams()
  for (const [name, value] of Object.entries(params)) {
    if (Array.isArray(value)) {
      value.forEach((item) => query.append(name, item))
    } else if (value !== '') {
      query.set(name, String(value))
    }
  }
  return query.size ? `${path}?${query}` : path
}
