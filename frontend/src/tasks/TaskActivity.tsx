import { ActivityFeed } from '../activity/ActivityFeed'
import type { Task } from '../api/types'

export function TaskActivity({ task }: { task: Task }) {
  return (
    <section aria-labelledby="activity-heading">
      <h2 id="activity-heading" className="mb-3 text-base font-semibold">
        Activity
      </h2>
      <ActivityFeed filters={{ project: task.project_key, task: task.number }} target="this task" />
    </section>
  )
}
