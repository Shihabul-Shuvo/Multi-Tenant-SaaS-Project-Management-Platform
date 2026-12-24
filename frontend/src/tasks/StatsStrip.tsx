import type { Project } from '../api/types'
import { formatDate } from '../lib/dates'
import { useProjectStats } from '../projects/api'

export function StatsStrip({ project }: { project: Project }) {
  const { data: stats } = useProjectStats(project.key)
  const done = stats && stats.total > 0 ? Math.round((stats.by_status.done / stats.total) * 100) : 0

  return (
    <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
      <Stat label="Tasks" value={stats?.total} />
      <Stat label="Done" value={stats && `${done}%`} />
      <Stat label="Overdue" value={stats?.overdue} isAlert={Boolean(stats?.overdue)} />
      <Stat label="Unassigned" value={stats?.unassigned} />
      {project.due_date && <Stat label="Due" value={formatDate(project.due_date)} />}
    </dl>
  )
}

interface StatProps {
  label: string
  value?: string | number
  isAlert?: boolean
}

function Stat({ label, value = '–', isAlert }: StatProps) {
  return (
    <div className="flex gap-1.5">
      <dt className="text-muted">{label}</dt>
      <dd className={`font-semibold tabular-nums ${isAlert ? 'text-danger' : ''}`}>{value}</dd>
    </div>
  )
}
