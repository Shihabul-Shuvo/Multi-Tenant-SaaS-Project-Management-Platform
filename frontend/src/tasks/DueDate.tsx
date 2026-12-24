import type { Task } from '../api/types'
import { formatDate, isOverdue } from '../lib/dates'

/** `label` is the word before the date. Lists use it, the details panel has its own. */
export function DueDate({ task, label = 'Due ' }: { task: Task; label?: string }) {
  if (!task.due_date) return null
  const overdue = isOverdue(task)
  return (
    <span className={overdue ? 'font-medium text-danger' : ''}>
      {overdue ? 'Overdue, ' : label}
      {formatDate(task.due_date)}
    </span>
  )
}
