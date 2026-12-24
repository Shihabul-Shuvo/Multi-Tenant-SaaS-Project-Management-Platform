import type { Tokens } from './types'

const STORAGE_KEY = 'auth-tokens'
const listeners = new Set<() => void>()

export function getTokens(): Tokens | null {
  const stored = localStorage.getItem(STORAGE_KEY)
  return stored ? (JSON.parse(stored) as Tokens) : null
}

export function setTokens(tokens: Tokens | null) {
  if (tokens) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens))
  } else {
    localStorage.removeItem(STORAGE_KEY)
  }
  listeners.forEach((listener) => listener())
}

export function subscribeToTokens(listener: () => void) {
  listeners.add(listener)
  // Fires when another tab signs in or out.
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}
