import { useQueryClient } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'
import { useLocation, type Location } from 'react-router'
import { api } from '../api/client'
import { useOne } from '../api/hooks'
import { getTokens, setTokens, subscribeToTokens } from '../api/tokens'
import type { Tokens, User } from '../api/types'

export interface Credentials {
  email: string
  password: string
}

export function useIsSignedIn() {
  return useSyncExternalStore(subscribeToTokens, () => getTokens() !== null)
}

export function useCurrentUser() {
  return useOne<User>('/auth/me/')
}

export function useSignIn() {
  const queryClient = useQueryClient()
  return async (credentials: Credentials) => {
    const tokens = await api.post<Tokens>('/auth/login/', credentials)
    // Whoever used this tab before must not leave data behind.
    queryClient.clear()
    setTokens(tokens)
  }
}

export async function signOut(nextPath = '/login') {
  const tokens = getTokens()
  if (tokens) {
    // The user leaves either way. A token that was not revoked still expires.
    await api.post('/auth/logout/', { refresh: tokens.refresh }).catch(() => undefined)
  }
  setTokens(null)
  // A full page load also drops every cached response.
  window.location.assign(nextPath)
}

/** The page that sent the user to sign in, so they can go back to it afterwards. */
export function useReturnPath() {
  const state = useLocation().state as { from?: Location } | null
  return state?.from ? state.from.pathname + state.from.search : '/'
}
