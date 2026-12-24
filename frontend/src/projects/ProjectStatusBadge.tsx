import type { ProjectStatus } from '../api/types'
import { PROJECT_STATUS_LABELS } from '../lib/labels'

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  const colors = status === 'active' ? 'bg-accent-soft text-accent-strong' : 'bg-column text-muted'
  return (
    <span className={`rounded px-1.5 py-0.5 text-xs font-medium whitespace-nowrap ${colors}`}>
      {PROJECT_STATUS_LABELS[status]}
    </span>
  )
}
