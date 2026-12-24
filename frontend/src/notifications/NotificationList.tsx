import { Link } from 'react-router'
import { api } from '../api/client'
import { useApiMutation, useOne } from '../api/hooks'
import type { Notification, Page } from '../api/types'
import { useOrganization } from '../organizations/context'
import { Loading, LoadError } from '../ui/feedback'
import { TimeAgo } from '../ui/TimeAgo'

export function NotificationList({ onNavigate }: { onNavigate: () => void }) {
  const { organization, apiPath } = useOrganization()
  const notifications = useOne<Page<Notification>>(`${apiPath}/notifications/`)
  const markRead = useApiMutation((id: number) =>
    api.post<Notification>(`${apiPath}/notifications/${id}/read/`),
  )

  if (notifications.isPending) return <Loading />
  if (notifications.isError) {
    return <LoadError error={notifications.error} onRetry={notifications.refetch} />
  }
  if (notifications.data.results.length === 0) {
    return <p className="px-3 py-8 text-center text-muted">No notifications yet.</p>
  }

  return (
    <ul className="max-h-96 divide-y divide-line overflow-y-auto">
      {notifications.data.results.map((notification) => {
        const isUnread = notification.read_at === null
        return (
          <li key={notification.id}>
            <Link
              to={`/${organization.slug}/projects/${notification.project_key}/tasks/${notification.task_number}`}
              onClick={() => {
                if (isUnread) markRead.mutate(notification.id)
                onNavigate()
              }}
              className={`block px-3 py-2.5 -outline-offset-2 hover:bg-canvas ${isUnread ? 'bg-accent-soft' : ''}`}
            >
              {isUnread && <span className="sr-only">Unread: </span>}
              <span className={`block break-words ${isUnread ? 'font-medium' : ''}`}>
                {notification.message}
              </span>
              <TimeAgo value={notification.created_at} />
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
