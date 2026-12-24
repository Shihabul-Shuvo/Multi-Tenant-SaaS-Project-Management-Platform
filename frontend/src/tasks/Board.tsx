import { useSearchParams } from 'react-router'
import type { Project, Task, TaskStatus } from '../api/types'
import { TASK_STATUSES } from '../lib/labels'
import { EmptyState, ErrorMessage, Loading, LoadError } from '../ui/feedback'
import { LoadMore } from '../ui/LoadMore'
import { useBoardTasks, useMoveTask } from './api'
import { BoardColumn } from './BoardColumn'
import { BoardFilters } from './BoardFilters'

export function Board({ project }: { project: Project }) {
  const [searchParams] = useSearchParams()
  const filters = {
    search: searchParams.get('search') ?? '',
    assignee: searchParams.get('assignee') ?? '',
    priority: searchParams.get('priority') ?? '',
  }
  const isFiltered = Object.values(filters).some(Boolean)
  const tasks = useBoardTasks(project.key, filters)
  const move = useMoveTask(project.key)

  function moveTask(task: Task, status: TaskStatus) {
    if (task.status !== status) move.mutate({ task, status })
  }

  return (
    <>
      <BoardFilters project={project} filters={filters} />
      {move.isError && (
        <div className="mb-3">
          <ErrorMessage error={move.error} />
        </div>
      )}
      {tasks.isPending && <Loading label="Loading tasks" />}
      {tasks.isError && <LoadError error={tasks.error} onRetry={tasks.refetch} />}
      {tasks.data?.items.length === 0 && (
        <EmptyState title={isFiltered ? 'No tasks match these filters' : 'No tasks yet'} />
      )}
      {tasks.data && tasks.data.items.length > 0 && (
        <>
          <div
            // While new filters load, the previous results stay visible but faded.
            aria-busy={tasks.isPlaceholderData}
            className="relative -mx-4 flex snap-x scroll-px-4 items-start gap-3 overflow-x-auto px-4 pb-2 aria-busy:opacity-50 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0"
          >
            {TASK_STATUSES.map((status) => (
              <BoardColumn
                key={status}
                project={project}
                status={status}
                tasks={tasks.data.items.filter((task) => task.status === status)}
                hasMore={tasks.hasNextPage}
                onDropTask={(taskId) => {
                  const task = tasks.data.items.find(({ id }) => id === taskId)
                  if (task) moveTask(task, status)
                }}
                onMoveTask={moveTask}
              />
            ))}
          </div>
          <LoadMore
            shown={tasks.data.items.length}
            total={tasks.data.total}
            noun="tasks"
            query={tasks}
          />
        </>
      )}
    </>
  )
}
