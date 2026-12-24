import { Link } from 'react-router'
import type { Activity } from '../api/types'
import { useOrganization } from '../organizations/context'
import { TimeAgo } from '../ui/TimeAgo'
import { describeChange, VERB_LABELS } from './describe'

interface ActivityItemProps {
  activity: Activity
  target?: string
}

export function ActivityItem({ activity, target }: ActivityItemProps) {
  const changes = Object.entries(activity.changes)
  return (
    <li className="px-4 py-2.5">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <p className="min-w-0 flex-1 basis-60 break-words">
          <span className="font-medium">{activity.actor?.full_name ?? 'Deleted user'}</span>{' '}
          {VERB_LABELS[activity.verb]} {/* Someone who joins is both the actor and the target. */}
          {activity.verb !== 'member_joined' && (target ?? <Target activity={activity} />)}
        </p>
        <TimeAgo value={activity.created_at} />
      </div>
      {changes.length > 0 && (
        <ul className="mt-0.5 text-xs break-words text-muted">
          {changes.map(([field, [before, after]]) => (
            <li key={field}>{describeChange(field, before, after)}</li>
          ))}
        </ul>
      )}
    </li>
  )
}

function Target({ activity }: { activity: Activity }) {
  const { organization } = useOrganization()
  const { project_key: projectKey, task_number: taskNumber, target, verb } = activity

  if (projectKey === null || verb.startsWith('project_member')) return target

  const projectUrl = `/${organization.slug}/projects/${projectKey}`
  const isTask = verb.startsWith('task')
  // A deleted task leaves only its name behind.
  if (isTask && taskNumber === null) return target

  return (
    <Link
      to={isTask ? `${projectUrl}/tasks/${taskNumber}` : projectUrl}
      className="hover:underline"
    >
      {target}
    </Link>
  )
}
