import { formatDateTime, formatTimeAgo } from '../lib/dates'

export function TimeAgo({ value }: { value: string }) {
  return (
    <time dateTime={value} title={formatDateTime(value)} className="text-xs text-muted">
      {formatTimeAgo(value)}
    </time>
  )
}
