import { api } from '../api/client'
import { useApiMutation, useOne } from '../api/hooks'
import type { Notification, Page } from '../api/types'
import { useOrganization } from '../organizations/context'
import { Dropdown } from '../ui/Dropdown'
import { BellIcon } from '../ui/icons'
import { NotificationList } from './NotificationList'

const POLL_INTERVAL = 30_000

export function NotificationsMenu() {
  const { apiPath } = useOrganization()
  const unread = useOne<Page<Notification>>(
    `${apiPath}/notifications/`,
    { unread: 'true', page_size: 1 },
    { refetchInterval: POLL_INTERVAL },
  )
  const markAllRead = useApiMutation(() => api.post(`${apiPath}/notifications/read-all/`))
  const count = unread.data?.count ?? 0

  return (
    <Dropdown
      label={count > 0 ? `Notifications, ${count} unread` : 'Notifications'}
      trigger={
        <>
          <BellIcon />
          {count > 0 && (
            <span className="absolute top-0.5 right-0 min-w-4 rounded-full bg-danger px-1 text-center text-[0.625rem] leading-4 font-semibold text-white">
              {count > 99 ? '99+' : count}
            </span>
          )}
        </>
      }
      triggerClassName="relative flex size-9 items-center justify-center rounded text-muted hover:bg-canvas hover:text-ink"
      panelClassName="-right-10 w-[calc(100vw-1rem)] max-w-sm sm:right-0"
    >
      {(close) => (
        <>
          <div className="flex items-center justify-between border-b border-line px-3 py-2">
            <h2 className="font-semibold">Notifications</h2>
            {count > 0 && (
              <button
                type="button"
                disabled={markAllRead.isPending}
                onClick={() => markAllRead.mutate()}
                className="rounded px-1 py-1 text-xs text-accent hover:underline"
              >
                Mark all as read
              </button>
            )}
          </div>
          <NotificationList onNavigate={close} />
        </>
      )}
    </Dropdown>
  )
}
