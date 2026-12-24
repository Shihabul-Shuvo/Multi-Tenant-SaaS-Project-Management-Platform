import { useMutation } from '@tanstack/react-query'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { api, ApiError } from '../api/client'
import type { User } from '../api/types'
import { textValue } from '../lib/forms'
import { Button } from '../ui/Button'
import { ErrorMessage } from '../ui/feedback'
import { TextField } from '../ui/Field'
import { LINK } from '../ui/styles'
import { AuthCard } from './AuthCard'
import { useIsSignedIn, useReturnPath, useSignIn, type Credentials } from './session'

interface Registration extends Credentials {
  full_name: string
}

export function RegisterPage() {
  const isSignedIn = useIsSignedIn()
  const returnPath = useReturnPath()
  const location = useLocation()
  const signIn = useSignIn()
  const register = useMutation({
    mutationFn: async (registration: Registration) => {
      await api.post<User>('/auth/register/', registration)
      await signIn({ email: registration.email, password: registration.password })
    },
  })

  if (isSignedIn) return <Navigate to={returnPath} replace />

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    register.mutate({
      full_name: textValue(form, 'full_name'),
      email: textValue(form, 'email'),
      password: String(form.get('password')),
    })
  }

  const errors = register.error instanceof ApiError ? register.error.fields : {}

  return (
    <AuthCard title="Create an account">
      <form onSubmit={handleSubmit} className="space-y-4">
        <TextField
          label="Full name"
          name="full_name"
          autoComplete="name"
          maxLength={150}
          required
          errors={errors.full_name}
        />
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="username"
          required
          errors={errors.email}
        />
        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
          required
          hint="At least 8 characters."
          errors={errors.password}
        />
        <ErrorMessage error={register.error} />
        <Button type="submit" variant="primary" className="w-full" disabled={register.isPending}>
          {register.isPending ? 'Creating account…' : 'Create account'}
        </Button>
      </form>
      <p className="mt-4 text-muted">
        Already have an account?{' '}
        <Link to="/login" state={location.state} className={LINK}>
          Sign in
        </Link>
      </p>
    </AuthCard>
  )
}
