import type { User } from '../api/types'

/** Decorative: always show or label the name next to it. */
export function Avatar({ user }: { user: User }) {
  const words = user.full_name.split(/\s+/)
  const initials = words[0].charAt(0) + (words.length > 1 ? words[words.length - 1].charAt(0) : '')
  return (
    <span
      aria-hidden="true"
      title={user.full_name}
      className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-column text-[0.6875rem] font-semibold text-ink uppercase"
    >
      {initials}
    </span>
  )
}

export function Person({ user, fallback }: { user: User | null; fallback: string }) {
  if (!user) return <span className="text-muted">{fallback}</span>
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <Avatar user={user} />
      <span className="truncate">{user.full_name}</span>
    </span>
  )
}
