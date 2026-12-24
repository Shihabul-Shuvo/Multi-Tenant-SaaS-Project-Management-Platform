import { useState, type DragEvent } from 'react'
import type { Project, Task, TaskStatus } from '../api/types'
import { TASK_STATUS_LABELS } from '../lib/labels'
import { droppedTaskId, isTaskDrag } from './drag'
import { TaskCard } from './TaskCard'

interface BoardColumnProps {
  project: Project
  status: TaskStatus
  tasks: Task[]
  hasMore: boolean
  onDropTask: (taskId: number) => void
  onMoveTask: (task: Task, status: TaskStatus) => void
}

export function BoardColumn({
  project,
  status,
  tasks,
  hasMore,
  onDropTask,
  onMoveTask,
}: BoardColumnProps) {
  const [isTarget, setIsTarget] = useState(false)
  const headingId = `column-${status}`

  function handleDragOver(event: DragEvent) {
    if (!isTaskDrag(event)) return
    event.preventDefault() // allows dropping here
    setIsTarget(true)
  }

  function handleDragLeave(event: DragEvent) {
    // Also fires when the pointer moves onto a card inside the column.
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsTarget(false)
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault()
    setIsTarget(false)
    onDropTask(droppedTaskId(event))
  }

  return (
    <section
      aria-labelledby={headingId}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`w-[80vw] max-w-80 shrink-0 snap-start self-stretch rounded-md bg-column p-2 lg:w-auto lg:max-w-none lg:min-w-0 ${
        isTarget ? 'outline-2 -outline-offset-2 outline-accent' : ''
      }`}
    >
      <h2 id={headingId} className="flex justify-between px-1 pt-0.5 pb-2 font-semibold">
        {TASK_STATUS_LABELS[status]}
        <span className="font-normal text-muted tabular-nums">
          {tasks.length}
          {hasMore && '+'}
        </span>
      </h2>
      {tasks.length === 0 ? (
        <p className="px-1 py-4 text-center text-xs text-muted">No tasks</p>
      ) : (
        <ul className="space-y-2">
          {tasks.map((task) => (
            <TaskCard key={task.id} project={project} task={task} onMove={onMoveTask} />
          ))}
        </ul>
      )}
    </section>
  )
}
