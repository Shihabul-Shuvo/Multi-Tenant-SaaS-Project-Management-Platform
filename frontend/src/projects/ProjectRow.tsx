import { Link } from 'react-router'
import type { Project } from '../api/types'
import { formatDate } from '../lib/dates'
import { ProjectStatusBadge } from './ProjectStatusBadge'

export function ProjectRow({ project }: { project: Project }) {
  const { task_count: total, done_count: done } = project
  return (
    <li className="relative grid items-center gap-x-6 gap-y-2 px-4 py-3 hover:bg-canvas sm:grid-cols-[minmax(0,1fr)_5rem_13rem_7rem]">
      <div className="min-w-0">
        {/* The pseudo-element makes the whole row clickable. */}
        <Link
          to={`projects/${project.key}`}
          className="font-medium after:absolute after:inset-0 hover:underline"
        >
          {project.name}
        </Link>
        <p className="truncate text-xs text-muted">
          {project.key}
          {project.description && ` · ${project.description}`}
        </p>
      </div>
      <div>
        <ProjectStatusBadge status={project.status} />
      </div>
      <div className="flex items-center gap-3">
        <progress
          max={total || 1}
          value={done}
          aria-label={`Progress of ${project.name}`}
          className="progress h-1.5 flex-1"
        />
        <span className="w-20 text-xs text-muted tabular-nums">
          {total === 0 ? 'No tasks' : `${done} of ${total} done`}
        </span>
      </div>
      <p className="text-xs text-muted sm:text-right">
        {project.due_date ? `Due ${formatDate(project.due_date)}` : 'No due date'}
      </p>
    </li>
  )
}
