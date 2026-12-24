import { useMutation } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { api, ApiError } from '../api/client'
import { textValue } from '../lib/forms'
import { Button } from '../ui/Button'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { Dialog, DialogActions } from '../ui/Dialog'
import { ErrorMessage } from '../ui/feedback'
import { TextField } from '../ui/Field'
import { useRenameOrganization } from './api'
import { useOrganization } from './context'

export function OrganizationSettingsDialog({ onClose }: { onClose: () => void }) {
  const { organization } = useOrganization()
  const [isDeleting, setIsDeleting] = useState(false)
  const rename = useRenameOrganization()
  const errors = rename.error instanceof ApiError ? rename.error.fields : {}

  if (isDeleting) return <DeleteOrganizationDialog onClose={onClose} />

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = textValue(new FormData(event.currentTarget), 'name')
    rename.mutate(name, { onSuccess: onClose })
  }

  return (
    <Dialog title="Organization settings" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <TextField
          label="Name"
          name="name"
          defaultValue={organization.name}
          maxLength={100}
          required
          hint="The address of the organization stays the same."
          errors={errors.name}
        />
        <ErrorMessage error={rename.error} />
        <DialogActions>
          <Button variant="quiet" className="mr-auto" onClick={() => setIsDeleting(true)}>
            Delete organization
          </Button>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={rename.isPending}>
            Save
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

function DeleteOrganizationDialog({ onClose }: { onClose: () => void }) {
  const { apiPath, organization } = useOrganization()
  const remove = useMutation({
    mutationFn: () => api.delete(`${apiPath}/`),
    onSuccess: () => window.location.assign('/'),
  })
  return (
    <ConfirmDialog
      title={`Delete ${organization.name}?`}
      message="This deletes all its projects, tasks and comments for everyone. It cannot be undone."
      confirmLabel="Delete organization"
      error={remove.error}
      isPending={remove.isPending}
      onConfirm={() => remove.mutate()}
      onClose={onClose}
    />
  )
}
