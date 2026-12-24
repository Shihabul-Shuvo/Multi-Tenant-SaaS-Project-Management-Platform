import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '../api/client'
import { useApiMutation } from '../api/hooks'
import type { Membership, Role } from '../api/types'
import { ROLE_LABELS } from '../lib/labels'
import { canManageOrganization } from '../lib/permissions'
import { Avatar } from '../ui/Avatar'
import { Button } from '../ui/Button'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { ErrorMessage } from '../ui/feedback'
import { useChangeRole } from './api'
import { useOrganization } from './context'

export function MemberRow({ membership }: { membership: Membership }) {
  const { role, user } = useOrganization()
  const [isConfirming, setIsConfirming] = useState(false)
  const changeRole = useChangeRole(membership)
  const isAdmin = canManageOrganization(role)
  const isSelf = membership.user.id === user.id

  return (
    <li className="px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Avatar user={membership.user} />
        <div className="min-w-0 flex-1 basis-40">
          <p className="truncate font-medium">
            {membership.user.full_name}
            {isSelf && <span className="font-normal text-muted"> (you)</span>}
          </p>
          <p className="truncate text-xs text-muted">{membership.user.email}</p>
        </div>
        {isAdmin ? (
          <select
            aria-label={`Role of ${membership.user.full_name}`}
            value={changeRole.isPending ? changeRole.variables : membership.role}
            disabled={changeRole.isPending}
            onChange={(event) => changeRole.mutate(event.target.value as Role)}
            className="h-9 w-28 rounded border border-line bg-surface px-2"
          >
            {Object.entries(ROLE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        ) : (
          <span className="text-muted">{ROLE_LABELS[membership.role]}</span>
        )}
        {(isAdmin || isSelf) && (
          <Button
            variant="quiet"
            className="ml-auto w-20"
            aria-label={isSelf ? 'Leave organization' : `Remove ${membership.user.full_name}`}
            onClick={() => setIsConfirming(true)}
          >
            {isSelf ? 'Leave' : 'Remove'}
          </Button>
        )}
      </div>
      {changeRole.isError && (
        <div className="mt-2">
          <ErrorMessage error={changeRole.error} />
        </div>
      )}
      {isConfirming &&
        (isSelf ? (
          <LeaveDialog membership={membership} onClose={() => setIsConfirming(false)} />
        ) : (
          <RemoveDialog membership={membership} onClose={() => setIsConfirming(false)} />
        ))}
    </li>
  )
}

interface MembershipDialogProps {
  membership: Membership
  onClose: () => void
}

function RemoveDialog({ membership, onClose }: MembershipDialogProps) {
  const { apiPath, organization } = useOrganization()
  const remove = useApiMutation(() => api.delete(`${apiPath}/members/${membership.id}/`))
  return (
    <ConfirmDialog
      title={`Remove ${membership.user.full_name}?`}
      message={`They lose access to ${organization.name} and all its projects. Their open tasks become unassigned.`}
      confirmLabel="Remove member"
      error={remove.error}
      isPending={remove.isPending}
      onConfirm={() => remove.mutate()}
      onClose={onClose}
    />
  )
}

function LeaveDialog({ membership, onClose }: MembershipDialogProps) {
  const { apiPath, organization } = useOrganization()
  const leave = useMutation({
    mutationFn: () => api.delete(`${apiPath}/members/${membership.id}/`),
    // Nothing cached for this organization may be shown any more, so start afresh.
    onSuccess: () => window.location.assign('/'),
  })
  return (
    <ConfirmDialog
      title={`Leave ${organization.name}?`}
      message="You lose access to its projects, and your open tasks become unassigned. An admin has to invite you again if you want to come back."
      confirmLabel="Leave organization"
      error={leave.error}
      isPending={leave.isPending}
      onConfirm={() => leave.mutate()}
      onClose={onClose}
    />
  )
}
