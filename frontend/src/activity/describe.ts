import type { ActivityVerb, ChangeValue } from '../api/types'
import { formatDate } from '../lib/dates'
import {
  PRIORITY_LABELS,
  PROJECT_STATUS_LABELS,
  ROLE_LABELS,
  TASK_STATUS_LABELS,
} from '../lib/labels'

/** Reads as "<actor> <verb> <target>". */
export const VERB_LABELS: Record<ActivityVerb, string> = {
  member_invited: 'invited',
  member_joined: 'joined the organization',
  member_removed: 'removed from the organization:',
  member_role_changed: 'changed the role of',
  project_created: 'created the project',
  project_updated: 'updated the project',
  project_deleted: 'deleted the project',
  project_member_added: 'added to the project:',
  project_member_removed: 'removed from the project:',
  task_created: 'created',
  task_updated: 'updated',
  task_deleted: 'deleted',
  task_commented: 'commented on',
}

const FIELD_LABELS: Record<string, string> = {
  title: 'Title',
  name: 'Name',
  description: 'Description',
  status: 'Status',
  priority: 'Priority',
  assignee: 'Assignee',
  role: 'Role',
  start_date: 'Start date',
  due_date: 'Due date',
}

const VALUE_LABELS: Record<string, Record<string, string>> = {
  status: { ...TASK_STATUS_LABELS, ...PROJECT_STATUS_LABELS },
  priority: PRIORITY_LABELS,
  role: ROLE_LABELS,
}

export function describeChange(field: string, before: ChangeValue, after: ChangeValue) {
  const label = FIELD_LABELS[field] ?? field
  // Descriptions can be thousands of characters long.
  if (field === 'description') return `${label} changed`
  return `${label}: ${describeValue(field, before)} → ${describeValue(field, after)}`
}

function describeValue(field: string, value: ChangeValue) {
  if (value === null || value === '') return 'none'
  if (field.endsWith('_date')) return formatDate(String(value))
  return VALUE_LABELS[field]?.[value] ?? String(value)
}
