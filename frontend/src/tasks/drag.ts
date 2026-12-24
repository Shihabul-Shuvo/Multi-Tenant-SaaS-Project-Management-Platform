import type { DragEvent } from 'react'

// A type of our own, so that columns ignore dragged text, links and files.
const TASK_ID = 'application/x-task-id'

export function startTaskDrag(event: DragEvent, taskId: number) {
  event.dataTransfer.setData(TASK_ID, String(taskId))
  event.dataTransfer.effectAllowed = 'move'
}

export function isTaskDrag(event: DragEvent) {
  return event.dataTransfer.types.includes(TASK_ID)
}

export function droppedTaskId(event: DragEvent) {
  return Number(event.dataTransfer.getData(TASK_ID))
}
