import type { Task, TaskStatus } from '../api/types'
import { TASK_STATUSES, TASK_STATUS_LABELS } from '../lib/labels'

interface StatusSelectProps {
  task: Task
  disabled?: boolean
  onChange: (status: TaskStatus) => void
}

export function StatusSelect({ task, disabled, onChange }: StatusSelectProps) {
  return (
    <select
      aria-label={`Status of ${task.reference}`}
      value={task.status}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value as TaskStatus)}
      className="h-8 max-w-full rounded border border-line bg-surface px-1.5 hover:border-line-strong"
    >
      {TASK_STATUSES.map((status) => (
        <option key={status} value={status}>
          {TASK_STATUS_LABELS[status]}
        </option>
      ))}
    </select>
  )
}
