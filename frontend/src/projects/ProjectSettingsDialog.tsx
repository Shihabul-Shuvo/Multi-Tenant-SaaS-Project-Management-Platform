import { useState } from 'react'
import { useDeleteAndLeave } from '../api/hooks'
import type { Project } from '../api/types'
import { canDeleteProject } from '../lib/permissions'
import { useOrganization } from '../organizations/context'
import { Button } from '../ui/Button'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { useProjectPath } from './api'
import { ProjectFormDialog } from './ProjectFormDialog'

interface ProjectSettingsDialogProps {
  project: Project
  onClose: () => void
}

export function ProjectSettingsDialog({ project, onClose }: ProjectSettingsDialogProps) {
  const { role } = useOrganization()
  const [isDeleting, setIsDeleting] = useState(false)

  if (isDeleting) return <DeleteProjectDialog project={project} onClose={onClose} />

  return (
    <ProjectFormDialog
      project={project}
      onClose={onClose}
      deleteButton={
        canDeleteProject(role) && (
          <Button variant="quiet" className="mr-auto" onClick={() => setIsDeleting(true)}>
            Delete project
          </Button>
        )
      }
    />
  )
}

function DeleteProjectDialog({ project, onClose }: ProjectSettingsDialogProps) {
  const { organization } = useOrganization()
  const path = useProjectPath(project.key)
  const remove = useDeleteAndLeave(`${path}/`, `/${organization.slug}`)
  return (
    <ConfirmDialog
      title={`Delete ${project.name}?`}
      message="This deletes all its tasks and comments. It cannot be undone. To keep them, archive the project instead."
      confirmLabel="Delete project"
      error={remove.error}
      isPending={remove.isPending}
      onConfirm={() => remove.mutate()}
      onClose={onClose}
    />
  )
}
