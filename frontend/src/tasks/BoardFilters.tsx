import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import type { Project } from '../api/types'
import { PRIORITY_LABELS } from '../lib/labels'
import { useProjectMembers } from '../projects/api'
import { Button } from '../ui/Button'
import type { TaskFilters } from './api'

const SEARCH_DELAY = 300
const CONTROL = 'h-9 rounded border border-line bg-surface px-2.5 text-base sm:text-sm'

interface BoardFiltersProps {
  project: Project
  filters: TaskFilters
}

/** The filters live in the URL, so they survive opening a task and can be shared. */
export function BoardFilters({ project, filters }: BoardFiltersProps) {
  const [, setSearchParams] = useSearchParams()
  const [searchText, setSearchText] = useState(filters.search)
  const searchTimer = useRef<number>(undefined)
  const members = useProjectMembers(project.key)

  function setFilter(name: keyof TaskFilters, value: string) {
    setSearchParams(
      (params) => {
        if (value) params.set(name, value)
        else params.delete(name)
        return params
      },
      { replace: true },
    )
  }

  function changeSearch(text: string) {
    setSearchText(text)
    window.clearTimeout(searchTimer.current)
    searchTimer.current = window.setTimeout(() => setFilter('search', text.trim()), SEARCH_DELAY)
  }

  function clearFilters() {
    window.clearTimeout(searchTimer.current)
    setSearchText('')
    setSearchParams({}, { replace: true })
  }

  return (
    <div role="search" aria-label="Filter tasks" className="mb-4 flex flex-wrap gap-2">
      <input
        type="search"
        aria-label="Search tasks"
        placeholder="Search tasks"
        value={searchText}
        onChange={(event) => changeSearch(event.target.value)}
        className={`w-full sm:w-56 ${CONTROL}`}
      />
      <select
        aria-label="Assignee"
        value={filters.assignee}
        onChange={(event) => setFilter('assignee', event.target.value)}
        className={`min-w-0 flex-1 sm:flex-none ${CONTROL}`}
      >
        <option value="">Any assignee</option>
        <option value="me">Assigned to me</option>
        <option value="none">Unassigned</option>
        {members.data?.map(({ user }) => (
          <option key={user.id} value={user.id}>
            {user.full_name}
          </option>
        ))}
      </select>
      <select
        aria-label="Priority"
        value={filters.priority}
        onChange={(event) => setFilter('priority', event.target.value)}
        className={`min-w-0 flex-1 sm:flex-none ${CONTROL}`}
      >
        <option value="">Any priority</option>
        {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      {(searchText || filters.assignee || filters.priority) && (
        <Button variant="quiet" onClick={clearFilters}>
          Clear filters
        </Button>
      )}
    </div>
  )
}
