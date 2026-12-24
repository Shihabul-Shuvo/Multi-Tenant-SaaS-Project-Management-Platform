import { useMutation } from '@tanstack/react-query'
import type { FormEvent } from 'react'
import { api, ApiError } from '../api/client'
import { setTokens } from '../api/tokens'
import type { Tokens, User } from '../api/types'
import { Button } from '../ui/Button'
import { Dialog, DialogActions } from '../ui/Dialog'
import { ErrorMessage } from '../ui/feedback'
import { TextField } from '../ui/Field'

interface PasswordChange {
  current_password: string
  new_password: string
}

export function ChangePasswordDialog({ user, onClose }: { user: User; onClose: () => void }) {
  const change = useMutation({
    mutationFn: async (input: PasswordChange) => {
      await api.post('/auth/change-password/', input)
      // The API revokes every session, including this one, so start a new one here.
      const credentials = { email: user.email, password: input.new_password }
      setTokens(await api.post<Tokens>('/auth/login/', credentials))
    },
    onSuccess: onClose,
  })
  const errors = change.error instanceof ApiError ? change.error.fields : {}

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    change.mutate({
      current_password: String(form.get('current_password')),
      new_password: String(form.get('new_password')),
    })
  }

  return (
    <Dialog title="Change password" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <TextField
          label="Current password"
          name="current_password"
          type="password"
          autoComplete="current-password"
          required
          errors={errors.current_password}
        />
        <TextField
          label="New password"
          name="new_password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
          required
          hint="At least 8 characters. You will be signed out on your other devices."
          errors={errors.new_password}
        />
        <ErrorMessage error={change.error} />
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={change.isPending}>
            Change password
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
