import { useState } from 'react'
import { canManageOrganization } from '../lib/permissions'
import { Button } from '../ui/Button'
import { Loading, LoadError } from '../ui/feedback'
import { PANEL } from '../ui/styles'
import { useMembers } from './api'
import { useOrganization } from './context'
import { InvitationList } from './InvitationList'
import { InviteDialog } from './InviteDialog'
import { MemberRow } from './MemberRow'
import { OrganizationSettingsDialog } from './OrganizationSettingsDialog'

export function MembersPage() {
  const { organization, role } = useOrganization()
  const [openDialog, setOpenDialog] = useState<'invite' | 'settings' | null>(null)
  const members = useMembers()
  const isAdmin = canManageOrganization(role)

  return (
    <div className="mx-auto max-w-4xl">
      <title>{`Members · ${organization.name}`}</title>
      <div className="mb-4 flex min-h-9 flex-wrap items-center gap-2">
        <h1 className="mr-auto text-xl font-semibold">Members</h1>
        {isAdmin && (
          <>
            <Button onClick={() => setOpenDialog('settings')}>Organization settings</Button>
            <Button variant="primary" onClick={() => setOpenDialog('invite')}>
              Invite someone
            </Button>
          </>
        )}
      </div>

      {members.isPending && <Loading />}
      {members.isError && <LoadError error={members.error} onRetry={members.refetch} />}
      {members.data && (
        <ul className={`divide-y divide-line ${PANEL}`}>
          {members.data.map((membership) => (
            <MemberRow key={membership.id} membership={membership} />
          ))}
        </ul>
      )}

      {isAdmin && <InvitationList />}

      {openDialog === 'invite' && <InviteDialog onClose={() => setOpenDialog(null)} />}
      {openDialog === 'settings' && (
        <OrganizationSettingsDialog onClose={() => setOpenDialog(null)} />
      )}
    </div>
  )
}
