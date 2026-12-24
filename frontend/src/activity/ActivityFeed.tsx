import { usePages } from '../api/hooks'
import type { Activity } from '../api/types'
import type { Params } from '../api/client'
import { useOrganization } from '../organizations/context'
import { EmptyState, Loading, LoadError } from '../ui/feedback'
import { LoadMore } from '../ui/LoadMore'
import { PANEL } from '../ui/styles'
import { ActivityItem } from './ActivityItem'

interface ActivityFeedProps {
  filters: Params
  /** Replaces the name of the target where every entry is about the same thing. */
  target?: string
}

export function ActivityFeed({ filters, target }: ActivityFeedProps) {
  const { apiPath } = useOrganization()
  const activities = usePages<Activity>(`${apiPath}/activity/`, filters)

  if (activities.isPending) return <Loading />
  if (!activities.data) {
    return <LoadError error={activities.error} onRetry={activities.refetch} />
  }
  if (activities.data.items.length === 0) return <EmptyState title="No activity yet" />

  return (
    <>
      <ul className={`divide-y divide-line ${PANEL}`}>
        {activities.data.items.map((activity) => (
          <ActivityItem key={activity.id} activity={activity} target={target} />
        ))}
      </ul>
      <LoadMore
        shown={activities.data.items.length}
        total={activities.data.total}
        noun="events"
        query={activities}
      />
    </>
  )
}
