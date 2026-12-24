import type { ReactNode } from 'react'
import type { Project, Task } from '../api/types'
import { formatDateTime } from '../lib/dates'
import { TASK_STATUS_LABELS } from '../lib/labels'
import { canProgressTask } from '../lib/permissions'
import { useOrganization } from '../organizations/context'
import { Person } from '../ui/Avatar'
import { ErrorMessage } from '../ui/feedback'
import { PANEL } from '../ui/styles'
import { useUpdateTask } from './api'
import { DueDate } from './DueDate'
import { Priority } from './Priority'
import { StatusSelect } from './StatusSelect'

export function TaskDetails({ project, task }: { project: Project; task: Task }) {
  const { role, user } = useOrganization()
  const update = useUpdateTask(task)
  const status = update.variables?.status

  return (
    <aside aria-label="Details" className={`p-4 ${PANEL}`}>
      <dl className="space-y-3">
        <Detail label="Status">
          {canProgressTask(role, project, task, user.id) ? (
            <StatusSelect
              task={update.isPending && status ? { ...task, status } : task}
              disabled={update.isPending}
              onChange={(newStatus) => update.mutate({ status: newStatus })}
            />
          ) : (
            TASK_STATUS_LABELS[task.status]
          )}
        </Detail>
        <Detail label="Priority">
          <Priority level={task.priority} />
        </Detail>
        <Detail label="Assignee">
          <Person user={task.assignee} fallback="Unassigned" />
        </Detail>
        <Detail label="Due">
          {task.due_date ? (
            <DueDate task={task} label="" />
          ) : (
            <span className="text-muted">Not set</span>
          )}
        </Detail>
        <Detail label="Reporter">
          <Person user={task.reporter} fallback="Deleted user" />
        </Detail>
        <Detail label="Created">{formatDateTime(task.created_at)}</Detail>
        {task.completed_at && (
          <Detail label="Completed">{formatDateTime(task.completed_at)}</Detail>
        )}
      </dl>
      {update.isError && (
        <div className="mt-3">
          <ErrorMessage error={update.error} />
        </div>
      )}
    </aside>
  )
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid min-h-6 grid-cols-[5.5rem_minmax(0,1fr)] items-center">
      <dt className="text-muted">{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}
