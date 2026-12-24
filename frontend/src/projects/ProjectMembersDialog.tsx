import type { FormEvent } from 'react'
import type { Project } from '../api/types'
import { textValue } from '../lib/forms'
import { canManageTasks } from '../lib/permissions'
import { useMembers } from '../organizations/api'
import { useOrganization } from '../organizations/context'
import { Person } from '../ui/Avatar'
import { Button } from '../ui/Button'
import { Dialog, DialogActions } from '../ui/Dialog'
import { ErrorMessage, Loading, LoadError } from '../ui/feedback'
import { SelectField } from '../ui/Field'
import { useAddProjectMember, useProjectMembers, useRemoveProjectMember } from './api'

interface ProjectMembersDialogProps {
  project: Project
  onClose: () => void
}

export function ProjectMembersDialog({ project, onClose }: ProjectMembersDialogProps) {
  const { role } = useOrganization()
  const members = useProjectMembers(project.key)
  const remove = useRemoveProjectMember(project.key)
  const canManage = canManageTasks(role, project)

  return (
    <Dialog title="Project members" onClose={onClose}>
      {members.isPending && <Loading />}
      {members.isError && <LoadError error={members.error} onRetry={members.refetch} />}
      {members.data && (
        <ul className="divide-y divide-line border-y border-line">
          {members.data.map((member) => (
            <li key={member.id} className="flex min-h-12 items-center justify-between gap-3">
              <Person user={member.user} fallback="" />
              {canManage && (
                <Button
                  variant="quiet"
                  aria-label={`Remove ${member.user.full_name} from the project`}
                  disabled={remove.isPending}
                  onClick={() => remove.mutate(member.id)}
                >
                  Remove
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      <ErrorMessage error={remove.error} />
      {canManage && <AddMemberForm project={project} />}
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  )
}

function AddMemberForm({ project }: { project: Project }) {
  const organizationMembers = useMembers()
  const projectMembers = useProjectMembers(project.key)
  const add = useAddProjectMember(project.key)

  const joinedIds = new Set(projectMembers.data?.map(({ user }) => user.id))
  const candidates = organizationMembers.data?.filter(({ user }) => !joinedIds.has(user.id)) ?? []

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    add.mutate(Number(textValue(new FormData(event.currentTarget), 'user_id')))
  }

  return (
    <div className="mt-4 space-y-3">
      {candidates.length > 0 ? (
        <form onSubmit={handleSubmit} className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <SelectField label="Add a member" name="user_id" required>
              {candidates.map(({ user }) => (
                <option key={user.id} value={user.id}>
                  {user.full_name}
                </option>
              ))}
            </SelectField>
          </div>
          <Button type="submit" variant="primary" disabled={add.isPending}>
            Add
          </Button>
        </form>
      ) : (
        projectMembers.data && (
          <p className="text-muted">Everyone in the organization is on this project.</p>
        )
      )}
      <ErrorMessage error={add.error} />
      <p className="text-xs text-muted">
        Removing someone unassigns their open tasks. Admins can see every project, but can only be
        assigned tasks in projects they are a member of.
      </p>
    </div>
  )
}
