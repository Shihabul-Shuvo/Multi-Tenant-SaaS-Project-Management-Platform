import type { Task } from '../api/types'

const dayAndMonth = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })
const fullDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})
const dateAndTime = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

const MINUTE = 60
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/** Formats an API date such as 2027-01-23. Leaves the year out when it is the current one. */
export function formatDate(value: string) {
  const date = new Date(`${value}T00:00`)
  const isThisYear = date.getFullYear() === new Date().getFullYear()
  return (isThisYear ? dayAndMonth : fullDate).format(date)
}

export function formatDateTime(value: string) {
  return dateAndTime.format(new Date(value))
}

export function formatTimeAgo(value: string) {
  const seconds = (Date.now() - new Date(value).getTime()) / 1000
  if (seconds < MINUTE) return 'just now'
  if (seconds < HOUR) return relative.format(-Math.floor(seconds / MINUTE), 'minute')
  if (seconds < DAY) return relative.format(-Math.floor(seconds / HOUR), 'hour')
  if (seconds < 7 * DAY) return relative.format(-Math.floor(seconds / DAY), 'day')
  return formatDate(value.slice(0, 10))
}

export function isOverdue(task: Pick<Task, 'due_date' | 'status'>) {
  // The API counts overdue tasks by the UTC date, so the board has to do the same.
  const today = new Date().toISOString().slice(0, 10)
  return task.due_date !== null && task.due_date < today && task.status !== 'done'
}
