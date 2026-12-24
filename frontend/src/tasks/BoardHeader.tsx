import { useState } from 'react'
import { Link } from 'react-router'
import type { Project } from '../api/types'
import { canManageProjects, canManageTasks, isReadOnly } from '../lib/permissions'
import { useOrganization } from '../organizations/context'
import { ProjectMembersDialog } from '../projects/ProjectMembersDialog'
import { ProjectSettingsDialog } from '../projects/ProjectSettingsDialog'
import { ProjectStatusBadge } from '../projects/ProjectStatusBadge'
import { Button } from '../ui/Button'
import { NewTaskDialog } from './NewTaskDialog'
import { StatsStrip } from './StatsStrip'

export function BoardHeader({ project }: { project: Project }) {
  const { organization, role } = useOrganization()
  const [openDialog, setOpenDialog] = useState<'task' | 'members' | 'settings' | null>(null)
  const closeDialog = () => setOpenDialog(null)

  return (
    <div className="mb-4">
      <Link to={`/${organization.slug}`} className="text-muted hover:underline">
        Projects
      </Link>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
        <h1 className="text-xl font-semibold break-words">{project.name}</h1>
        <ProjectStatusBadge status={project.status} />
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          <Button onClick={() => setOpenDialog('members')}>Members</Button>
          {canManageProjects(role) && (
            <Button onClick={() => setOpenDialog('settings')}>Settings</Button>
          )}
          {canManageTasks(role, project) && (
            <Button variant="primary" onClick={() => setOpenDialog('task')}>
              New task
            </Button>
          )}
        </div>
      </div>
      {project.description && (
        <p className="mt-2 max-w-3xl break-words whitespace-pre-line text-muted">
          {project.description}
        </p>
      )}
      <StatsStrip project={project} />
      {isReadOnly(project) && (
        <p className="mt-3 rounded bg-column px-3 py-2">
          This project is archived, so its tasks cannot be changed.
        </p>
      )}

      {openDialog === 'task' && <NewTaskDialog project={project} onClose={closeDialog} />}
      {openDialog === 'members' && <ProjectMembersDialog project={project} onClose={closeDialog} />}
      {openDialog === 'settings' && (
        <ProjectSettingsDialog project={project} onClose={closeDialog} />
      )}
    </div>
  )
}
