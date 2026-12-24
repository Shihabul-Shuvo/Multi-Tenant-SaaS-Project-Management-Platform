import type { ReactNode } from 'react'
import { ApiError } from '../api/client'
import { Button } from './Button'

export function Loading({ label = 'Loading' }: { label?: string }) {
  return (
    <p role="status" className="py-10 text-center text-muted">
      {label}…
    </p>
  )
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-md border border-dashed border-line-strong/50 px-4 py-10 text-center">
      <p className="font-medium">{title}</p>
      {children && <div className="mt-1 text-muted">{children}</div>}
    </div>
  )
}

/** For a failed action. Shows nothing while there is no error. */
export function ErrorMessage({ error }: { error: Error | null }) {
  if (!error) return null
  const formErrors = error instanceof ApiError ? error.fields.non_field_errors : undefined
  return (
    <p role="alert" className="rounded bg-danger-soft px-3 py-2 text-danger">
      {formErrors?.join(' ') ?? error.message}
    </p>
  )
}

/** For content that could not be loaded. */
export function LoadError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const isMissing = error instanceof ApiError && error.status === 404
  return (
    <div role="alert" className="py-10 text-center">
      <p className="mb-3">
        {isMissing ? 'This page does not exist, or you do not have access to it.' : error.message}
      </p>
      {!isMissing && <Button onClick={onRetry}>Try again</Button>}
    </div>
  )
}
