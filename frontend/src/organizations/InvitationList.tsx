import type { Invitation } from '../api/types'
import { formatDateTime } from '../lib/dates'
import { ROLE_LABELS } from '../lib/labels'
import { Button } from '../ui/Button'
import { ErrorMessage, LoadError } from '../ui/feedback'
import { PANEL } from '../ui/styles'
import { useInvitations, useRevokeInvitation } from './api'

export function InvitationList() {
  const invitations = useInvitations()

  if (invitations.isError) {
    return <LoadError error={invitations.error} onRetry={invitations.refetch} />
  }
  if (!invitations.data?.length) return null

  return (
    <section aria-labelledby="invitations-heading" className="mt-8">
      <h2 id="invitations-heading" className="mb-3 text-base font-semibold">
        Pending invitations
      </h2>
      <ul className={`divide-y divide-line ${PANEL}`}>
        {invitations.data.map((invitation) => (
          <InvitationRow key={invitation.id} invitation={invitation} />
        ))}
      </ul>
    </section>
  )
}

function InvitationRow({ invitation }: { invitation: Invitation }) {
  const revoke = useRevokeInvitation(invitation)
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
      <div className="min-w-0 flex-1 basis-40">
        <p className="truncate font-medium">{invitation.email}</p>
        <p className="text-xs text-muted">
          Invited by {invitation.invited_by.full_name}, expires{' '}
          {formatDateTime(invitation.expires_at)}
        </p>
      </div>
      <span className="text-muted">{ROLE_LABELS[invitation.role]}</span>
      <Button
        variant="quiet"
        aria-label={`Revoke the invitation for ${invitation.email}`}
        disabled={revoke.isPending}
        onClick={() => revoke.mutate()}
      >
        Revoke
      </Button>
      <ErrorMessage error={revoke.error} />
    </li>
  )
}
