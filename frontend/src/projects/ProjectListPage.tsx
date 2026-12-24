import { useState } from 'react'
import { useNavigate } from 'react-router'
import { canManageProjects, isReadOnly } from '../lib/permissions'
import { useOrganization } from '../organizations/context'
import { Button } from '../ui/Button'
import { EmptyState, Loading, LoadError } from '../ui/feedback'
import { PANEL } from '../ui/styles'
import { useProjects } from './api'
import { ProjectFormDialog } from './ProjectFormDialog'
import { ProjectRow } from './ProjectRow'

export function ProjectListPage() {
  const { organization, role } = useOrganization()
  const navigate = useNavigate()
  const projects = useProjects()
  const [isCreating, setIsCreating] = useState(false)
  const [showArchived, setShowArchived] = useState(false)

  const canCreate = canManageProjects(role)
  const hasArchived = projects.data?.some(isReadOnly)
  const visible = projects.data?.filter((project) => showArchived || !isReadOnly(project))

  return (
    <div className="mx-auto max-w-4xl">
      <title>{`Projects · ${organization.name}`}</title>
      <div className="mb-4 flex min-h-9 flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="mr-auto text-xl font-semibold">Projects</h1>
        {hasArchived && (
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(event) => setShowArchived(event.target.checked)}
              className="size-4 accent-accent"
            />
            Show archived
          </label>
        )}
        {canCreate && (
          <Button variant="primary" onClick={() => setIsCreating(true)}>
            New project
          </Button>
        )}
      </div>

      {projects.isPending && <Loading />}
      {projects.isError && <LoadError error={projects.error} onRetry={projects.refetch} />}
      {visible?.length === 0 && (
        <EmptyState title={hasArchived ? 'All projects are archived' : 'No projects yet'}>
          {canCreate
            ? 'Create a project to start adding tasks.'
            : 'You will see projects here once a manager adds you to one.'}
        </EmptyState>
      )}
      {visible && visible.length > 0 && (
        <ul className={`divide-y divide-line ${PANEL}`}>
          {visible.map((project) => (
            <ProjectRow key={project.id} project={project} />
          ))}
        </ul>
      )}

      {isCreating && (
        <ProjectFormDialog
          onClose={() => setIsCreating(false)}
          onSaved={(project) => navigate(`projects/${project.key}`)}
        />
      )}
    </div>
  )
}
