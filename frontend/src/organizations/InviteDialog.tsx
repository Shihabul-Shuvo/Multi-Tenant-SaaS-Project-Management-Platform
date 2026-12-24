import { useState, type FormEvent } from 'react'
import { ApiError } from '../api/client'
import type { CreatedInvitation, Role } from '../api/types'
import { textValue } from '../lib/forms'
import { ROLE_LABELS } from '../lib/labels'
import { Button } from '../ui/Button'
import { Dialog, DialogActions } from '../ui/Dialog'
import { ErrorMessage } from '../ui/feedback'
import { SelectField, TextField } from '../ui/Field'
import { useInvite } from './api'

export function InviteDialog({ onClose }: { onClose: () => void }) {
  const invite = useInvite()
  const errors = invite.error instanceof ApiError ? invite.error.fields : {}

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    invite.mutate({ email: textValue(form, 'email'), role: textValue(form, 'role') as Role })
  }

  return (
    <Dialog title="Invite someone" onClose={onClose}>
      {invite.data ? (
        <InvitationLink invitation={invite.data} onClose={onClose} />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <TextField label="Email" name="email" type="email" required errors={errors.email} />
          <SelectField
            label="Role"
            name="role"
            defaultValue="member"
            hint="Managers run projects and tasks. Members work on tasks assigned to them."
            errors={errors.role}
          >
            {Object.entries(ROLE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectField>
          <ErrorMessage error={invite.error} />
          <DialogActions>
            <Button onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={invite.isPending}>
              Send invitation
            </Button>
          </DialogActions>
        </form>
      )}
    </Dialog>
  )
}

interface InvitationLinkProps {
  invitation: CreatedInvitation
  onClose: () => void
}

function InvitationLink({ invitation, onClose }: InvitationLinkProps) {
  const [isCopied, setIsCopied] = useState(false)

  async function copyLink() {
    await navigator.clipboard.writeText(invitation.url)
    setIsCopied(true)
  }

  return (
    <>
      <p className="mb-4">
        An invitation is on its way to {invitation.email}. You can also share this link yourself. It
        is only shown now.
      </p>
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <TextField
            label="Invitation link"
            value={invitation.url}
            readOnly
            onFocus={(event) => event.target.select()}
          />
        </div>
        <Button onClick={copyLink}>{isCopied ? 'Copied' : 'Copy link'}</Button>
      </div>
      <DialogActions>
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      </DialogActions>
    </>
  )
}
