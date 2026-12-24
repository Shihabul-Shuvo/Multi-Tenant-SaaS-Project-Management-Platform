import { useState } from 'react'
import { Link, useParams } from 'react-router'
import type { Project, Task } from '../api/types'
import { canManageTasks, canProgressTask } from '../lib/permissions'
import { useOrganization } from '../organizations/context'
import { useProject } from '../projects/api'
import { Button } from '../ui/Button'
import { Loading, LoadError } from '../ui/feedback'
import { PANEL } from '../ui/styles'
import { useTask } from './api'
import { Comments } from './Comments'
import { DeleteTaskDialog } from './DeleteTaskDialog'
import { EditTaskDialog } from './EditTaskDialog'
import { TaskActivity } from './TaskActivity'
import { TaskDetails } from './TaskDetails'

export function TaskPage() {
  const { projectKey = '', number = '' } = useParams()
  const project = useProject(projectKey)
  const task = useTask(projectKey, number)

  if (project.isPending || task.isPending) return <Loading />
  if (!project.data) return <LoadError error={project.error} onRetry={project.refetch} />
  if (!task.data) return <LoadError error={task.error} onRetry={task.refetch} />

  // The key resets drafts and dialogs when a notification leads to another task.
  return <TaskView key={task.data.id} project={project.data} task={task.data} />
}

function TaskView({ project, task }: { project: Project; task: Task }) {
  const { organization, role, user } = useOrganization()
  const [openDialog, setOpenDialog] = useState<'edit' | 'delete' | null>(null)
  const projectUrl = `/${organization.slug}/projects/${project.key}`

  return (
    <>
      <title>{`${task.reference} ${task.title}`}</title>
      <nav aria-label="Breadcrumb" className="text-muted">
        <Link to={`/${organization.slug}`} className="hover:underline">
          Projects
        </Link>
        {' / '}
        <Link to={projectUrl} className="hover:underline">
          {project.name}
        </Link>
        {` / ${task.reference}`}
      </nav>
      <div className="mt-1 mb-4 flex flex-wrap items-start gap-x-4 gap-y-2">
        <h1 className="min-w-0 flex-1 basis-60 text-xl font-semibold break-words">{task.title}</h1>
        <div className="flex gap-2">
          {canProgressTask(role, project, task, user.id) && (
            <Button onClick={() => setOpenDialog('edit')}>Edit</Button>
          )}
          {canManageTasks(role, project) && (
            <Button variant="quiet" onClick={() => setOpenDialog('delete')}>
              Delete
            </Button>
          )}
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <TaskDetails project={project} task={task} />
        <div className="min-w-0 space-y-8 lg:order-first">
          <section aria-label="Description" className={`p-4 ${PANEL}`}>
            {task.description ? (
              <p className="max-w-prose break-words whitespace-pre-wrap">{task.description}</p>
            ) : (
              <p className="text-muted">No description.</p>
            )}
          </section>
          <Comments project={project} task={task} />
          <TaskActivity task={task} />
        </div>
      </div>

      {openDialog === 'edit' && <EditTaskDialog task={task} onClose={() => setOpenDialog(null)} />}
      {openDialog === 'delete' && (
        <DeleteTaskDialog task={task} projectUrl={projectUrl} onClose={() => setOpenDialog(null)} />
      )}
    </>
  )
}
