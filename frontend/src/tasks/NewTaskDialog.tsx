import type { Project } from '../api/types'
import { useCreateTask } from './api'
import { TaskFormDialog } from './TaskFormDialog'

export function NewTaskDialog({ project, onClose }: { project: Project; onClose: () => void }) {
  const create = useCreateTask(project.key)
  return (
    <TaskFormDialog
      title="New task"
      submitLabel="Create task"
      projectKey={project.key}
      error={create.error}
      isPending={create.isPending}
      onSubmit={(input) => create.mutate(input, { onSuccess: onClose })}
      onClose={onClose}
    />
  )
}
