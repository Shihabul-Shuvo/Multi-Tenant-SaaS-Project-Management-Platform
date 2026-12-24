import type { FormEvent, ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { ApiError } from '../api/client'
import { textValue } from '../lib/forms'
import { Button } from '../ui/Button'
import { DialogActions } from '../ui/Dialog'
import { ErrorMessage } from '../ui/feedback'
import { TextField } from '../ui/Field'
import { useCreateOrganization } from './api'

interface CreateOrganizationFormProps {
  onCreated?: () => void
  cancelButton?: ReactNode
}

export function CreateOrganizationForm({ onCreated, cancelButton }: CreateOrganizationFormProps) {
  const navigate = useNavigate()
  const create = useCreateOrganization()
  const errors = create.error instanceof ApiError ? create.error.fields : {}

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = textValue(new FormData(event.currentTarget), 'name')
    create.mutate(name, {
      onSuccess: (organization) => {
        onCreated?.()
        navigate(`/${organization.slug}`)
      },
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <TextField
        label="Organization name"
        name="name"
        maxLength={100}
        required
        hint="Usually your company or team. You will be its admin."
        errors={errors.name}
      />
      <ErrorMessage error={create.error} />
      <DialogActions>
        {cancelButton}
        <Button type="submit" variant="primary" disabled={create.isPending}>
          Create organization
        </Button>
      </DialogActions>
    </form>
  )
}
