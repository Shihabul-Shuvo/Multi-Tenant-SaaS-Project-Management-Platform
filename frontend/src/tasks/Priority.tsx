import type { Priority as PriorityLevel } from '../api/types'
import { PRIORITY_LABELS } from '../lib/labels'

const COLORS: Record<PriorityLevel, string> = {
  1: 'text-muted',
  2: 'text-muted',
  3: 'text-warning',
  4: 'text-danger',
}
const LEVELS: PriorityLevel[] = [1, 2, 3, 4]

export function Priority({ level }: { level: PriorityLevel }) {
  return (
    <span className={`inline-flex items-center gap-1 ${COLORS[level]}`}>
      <svg aria-hidden="true" viewBox="0 0 14 12" className="h-2.5 w-3" fill="currentColor">
        {LEVELS.map((bar) => (
          <rect
            key={bar}
            x={(bar - 1) * 3.7}
            y={12 - bar * 3}
            width="2.6"
            height={bar * 3}
            opacity={bar <= level ? 1 : 0.25}
          />
        ))}
      </svg>
      <span className="sr-only">Priority: </span>
      {PRIORITY_LABELS[level]}
    </span>
  )
}
