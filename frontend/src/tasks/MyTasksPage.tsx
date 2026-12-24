import { useState } from 'react'
import { Link } from 'react-router'
import type { Task, TaskStatus } from '../api/types'
import { TASK_STATUS_LABELS } from '../lib/labels'
import { useOrganization } from '../organizations/context'
import { EmptyState, Loading, LoadError } from '../ui/feedback'
import { LoadMore } from '../ui/LoadMore'
import { PANEL } from '../ui/styles'
import { useMyTasks } from './api'
import { DueDate } from './DueDate'
import { Priority } from './Priority'

const VIEWS: { label: string; statuses: TaskStatus[] }[] = [
  { label: 'Open', statuses: ['todo', 'in_progress', 'in_review'] },
  { label: 'Done', statuses: ['done'] },
]

export function MyTasksPage() {
  const { organization } = useOrganization()
  const [view, setView] = useState(VIEWS[0])
  const tasks = useMyTasks(view.statuses)

  return (
    <div className="mx-auto max-w-4xl">
      <title>{`My tasks · ${organization.name}`}</title>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">My tasks</h1>
        <div role="group" aria-label="Show" className="flex rounded border border-line bg-surface">
          {VIEWS.map((option) => (
            <button
              key={option.label}
              type="button"
              aria-pressed={option === view}
              onClick={() => setView(option)}
              className="h-9 px-3 text-muted aria-pressed:bg-accent-soft aria-pressed:font-medium aria-pressed:text-accent-strong"
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {tasks.isPending && <Loading />}
      {tasks.isError && <LoadError error={tasks.error} onRetry={tasks.refetch} />}
      {tasks.data?.items.length === 0 && (
        <EmptyState title={view === VIEWS[0] ? 'Nothing to do' : 'Nothing finished yet'}>
          Tasks assigned to you in any project appear here.
        </EmptyState>
      )}
      {tasks.data && tasks.data.items.length > 0 && (
        <>
          <ul className={`divide-y divide-line ${PANEL}`}>
            {tasks.data.items.map((task) => (
              <MyTaskRow key={task.id} task={task} />
            ))}
          </ul>
          <LoadMore
            shown={tasks.data.items.length}
            total={tasks.data.total}
            noun="tasks"
            query={tasks}
          />
        </>
      )}
    </div>
  )
}

function MyTaskRow({ task }: { task: Task }) {
  const { organization } = useOrganization()
  return (
    <li className="relative flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-canvas">
      <span className="w-16 text-xs text-muted">{task.reference}</span>
      <Link
        to={`/${organization.slug}/projects/${task.project_key}/tasks/${task.number}`}
        className="min-w-0 flex-1 basis-60 font-medium break-words after:absolute after:inset-0 hover:underline"
      >
        {task.title}
      </Link>
      <span className="w-20 text-xs text-muted">{TASK_STATUS_LABELS[task.status]}</span>
      <span className="w-16 text-xs">
        <Priority level={task.priority} />
      </span>
      <span className="w-28 text-xs text-muted">
        <DueDate task={task} />
      </span>
    </li>
  )
}
