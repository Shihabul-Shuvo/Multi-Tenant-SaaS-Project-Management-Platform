import { useDeleteAndLeave } from '../api/hooks'
import type { Task } from '../api/types'
import { useProjectPath } from '../projects/api'
import { ConfirmDialog } from '../ui/ConfirmDialog'

interface DeleteTaskDialogProps {
  task: Task
  projectUrl: string
  onClose: () => void
}

export function DeleteTaskDialog({ task, projectUrl, onClose }: DeleteTaskDialogProps) {
  const path = useProjectPath(task.project_key)
  const remove = useDeleteAndLeave(`${path}/tasks/${task.number}/`, projectUrl)
  return (
    <ConfirmDialog
      title={`Delete ${task.reference}?`}
      message={`“${task.title}” and its comments will be deleted. This cannot be undone.`}
      confirmLabel="Delete task"
      error={remove.error}
      isPending={remove.isPending}
      onConfirm={() => remove.mutate()}
      onClose={onClose}
    />
  )
}
