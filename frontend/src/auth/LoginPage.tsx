import { useMutation } from '@tanstack/react-query'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { textValue } from '../lib/forms'
import { Button } from '../ui/Button'
import { ErrorMessage } from '../ui/feedback'
import { TextField } from '../ui/Field'
import { LINK } from '../ui/styles'
import { AuthCard } from './AuthCard'
import { useIsSignedIn, useReturnPath, useSignIn } from './session'

const DEMO_PASSWORD = 'demo-pass-2026'
const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@demo.example' },
  { label: 'Manager', email: 'manager@demo.example' },
  { label: 'Member', email: 'member@demo.example' },
]

export function LoginPage() {
  const isSignedIn = useIsSignedIn()
  const returnPath = useReturnPath()
  const location = useLocation()
  const signIn = useMutation({ mutationFn: useSignIn() })

  if (isSignedIn) return <Navigate to={returnPath} replace />

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    signIn.mutate({
      email: textValue(form, 'email'),
      password: String(form.get('password')),
    })
  }

  return (
    <AuthCard title="Sign in">
      <form onSubmit={handleSubmit} className="space-y-4">
        <TextField label="Email" name="email" type="email" autoComplete="username" required />
        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
        <ErrorMessage error={signIn.error} />
        <Button type="submit" variant="primary" className="w-full" disabled={signIn.isPending}>
          {signIn.isPending ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
      <p className="mt-4 text-muted">
        No account yet?{' '}
        <Link to="/register" state={location.state} className={LINK}>
          Create one
        </Link>
      </p>

      <section aria-labelledby="demo-heading" className="mt-6 border-t border-line pt-5">
        <h2 id="demo-heading" className="font-semibold">
          Try the demo
        </h2>
        <p className="mt-1 mb-3 text-muted">
          Sign in to a sample organization. What you can do depends on the role.
        </p>
        <div className="grid grid-cols-3 gap-2">
          {DEMO_ACCOUNTS.map(({ label, email }) => (
            <Button
              key={email}
              disabled={signIn.isPending}
              onClick={() => signIn.mutate({ email, password: DEMO_PASSWORD })}
            >
              {label}
            </Button>
          ))}
        </div>
      </section>
    </AuthCard>
  )
}
