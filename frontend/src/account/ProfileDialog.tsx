import type { FormEvent } from 'react'
import { api, ApiError } from '../api/client'
import { useApiMutation } from '../api/hooks'
import type { User } from '../api/types'
import { textValue } from '../lib/forms'
import { Button } from '../ui/Button'
import { Dialog, DialogActions } from '../ui/Dialog'
import { ErrorMessage } from '../ui/feedback'
import { TextField } from '../ui/Field'

export function ProfileDialog({ user, onClose }: { user: User; onClose: () => void }) {
  const save = useApiMutation((input: { full_name: string }) => api.patch('/auth/me/', input))
  const errors = save.error instanceof ApiError ? save.error.fields : {}

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    save.mutate({ full_name: textValue(form, 'full_name') }, { onSuccess: onClose })
  }

  return (
    <Dialog title="Edit profile" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <TextField
          label="Full name"
          name="full_name"
          defaultValue={user.full_name}
          autoComplete="name"
          maxLength={150}
          required
          errors={errors.full_name}
        />
        <TextField label="Email" value={user.email} disabled hint="The email cannot be changed." />
        <ErrorMessage error={save.error} />
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={save.isPending}>
            Save
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
