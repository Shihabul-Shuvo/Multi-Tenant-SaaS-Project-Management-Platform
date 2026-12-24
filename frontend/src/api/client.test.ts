import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError } from './client'
import { getTokens, setTokens } from './tokens'

const OLD = { access: 'old-access', refresh: 'old-refresh' }
const NEW = { access: 'new-access', refresh: 'new-refresh' }

const unauthorized = () =>
  Response.json({ code: 'token_not_valid', message: 'Token is expired' }, { status: 401 })

/** Behaves like the API: accepts only the new access token, and each refresh token once. */
function fakeServer(refreshResponse: () => Response) {
  let refreshCount = 0
  const fetchMock = vi.fn(async (url: string, init: RequestInit) => {
    if (url === '/api/v1/auth/refresh/') {
      refreshCount += 1
      return refreshCount === 1 ? refreshResponse() : unauthorized()
    }
    const authorization = new Headers(init.headers).get('Authorization')
    return authorization === `Bearer ${NEW.access}` ? Response.json({ url }) : unauthorized()
  })
  vi.stubGlobal('fetch', fetchMock)
  return { refreshCount: () => refreshCount }
}

beforeEach(() => {
  const items = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
    removeItem: (key: string) => items.delete(key),
  })
  setTokens(OLD)
})

describe('token refresh', () => {
  it('refreshes once for requests that fail together and repeats all of them', async () => {
    const server = fakeServer(() => Response.json(NEW))

    const results = await Promise.all([api.get('/a/'), api.get('/b/'), api.get('/c/')])

    expect(results).toEqual([{ url: '/api/v1/a/' }, { url: '/api/v1/b/' }, { url: '/api/v1/c/' }])
    expect(server.refreshCount()).toBe(1)
    expect(getTokens()).toEqual(NEW)
  })

  it('signs out when the refresh token is rejected', async () => {
    fakeServer(unauthorized)

    await expect(api.get('/a/')).rejects.toBeInstanceOf(ApiError)
    expect(getTokens()).toBeNull()
  })

  it('stays signed in when the server fails during a refresh', async () => {
    fakeServer(() => new Response('Bad gateway', { status: 502 }))

    await expect(api.get('/a/')).rejects.toMatchObject({ status: 502, code: 'server_error' })
    expect(getTokens()).toEqual(OLD)
  })

  it('uses the tokens of another tab that refreshed first', async () => {
    fakeServer(() => {
      setTokens(NEW)
      return unauthorized()
    })

    await expect(api.get('/a/')).resolves.toEqual({ url: '/api/v1/a/' })
    expect(getTokens()).toEqual(NEW)
  })
})
