import { Link } from 'react-router'
import type { Project, Task, TaskStatus } from '../api/types'
import { canProgressTask } from '../lib/permissions'
import { useOrganization } from '../organizations/context'
import { Avatar } from '../ui/Avatar'
import { CommentIcon } from '../ui/icons'
import { startTaskDrag } from './drag'
import { DueDate } from './DueDate'
import { Priority } from './Priority'
import { StatusSelect } from './StatusSelect'

interface TaskCardProps {
  project: Project
  task: Task
  onMove: (task: Task, status: TaskStatus) => void
}

export function TaskCard({ project, task, onMove }: TaskCardProps) {
  const { organization, role, user } = useOrganization()
  const canMove = canProgressTask(role, project, task, user.id)

  return (
    <li
      draggable={canMove}
      onDragStart={(event) => startTaskDrag(event, task.id)}
      className={`rounded border border-line bg-surface p-2.5 ${
        canMove ? 'cursor-grab hover:border-line-strong active:cursor-grabbing' : ''
      }`}
    >
      <Link
        to={`/${organization.slug}/projects/${project.key}/tasks/${task.number}`}
        // Otherwise the browser would drag the link instead of the card.
        draggable={false}
        className="font-medium break-words hover:underline"
      >
        {task.title}
      </Link>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
        <span>{task.reference}</span>
        <Priority level={task.priority} />
        <DueDate task={task} />
        {task.comment_count > 0 && (
          <span className="inline-flex items-center gap-1">
            <CommentIcon />
            {task.comment_count}
            <span className="sr-only">comments</span>
          </span>
        )}
      </div>
      <div className="mt-2 flex min-h-8 items-center justify-between gap-2 text-xs">
        {task.assignee ? (
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <Avatar user={task.assignee} />
            <span className="truncate">{task.assignee.full_name}</span>
          </span>
        ) : (
          <span className="text-muted">Unassigned</span>
        )}
        {canMove && <StatusSelect task={task} onChange={(status) => onMove(task, status)} />}
      </div>
    </li>
  )
}
