import type { FormEvent } from 'react'
import { ApiError } from '../api/client'
import type { Task } from '../api/types'
import { textValue } from '../lib/forms'
import { canManageProjects } from '../lib/permissions'
import { useOrganization } from '../organizations/context'
import { Button } from '../ui/Button'
import { Dialog, DialogActions } from '../ui/Dialog'
import { ErrorMessage } from '../ui/feedback'
import { TextAreaField } from '../ui/Field'
import { useUpdateTask } from './api'
import { TaskFormDialog } from './TaskFormDialog'

interface EditTaskDialogProps {
  task: Task
  onClose: () => void
}

/** Managers edit every field. The assignee may only edit the description. */
export function EditTaskDialog({ task, onClose }: EditTaskDialogProps) {
  const { role } = useOrganization()
  const update = useUpdateTask(task)

  if (!canManageProjects(role)) return <EditDescriptionDialog task={task} onClose={onClose} />

  return (
    <TaskFormDialog
      title={`Edit ${task.reference}`}
      submitLabel="Save"
      projectKey={task.project_key}
      task={task}
      error={update.error}
      isPending={update.isPending}
      onSubmit={(input) => update.mutate(input, { onSuccess: onClose })}
      onClose={onClose}
    />
  )
}

function EditDescriptionDialog({ task, onClose }: EditTaskDialogProps) {
  const update = useUpdateTask(task)
  const errors = update.error instanceof ApiError ? update.error.fields : {}

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const description = textValue(new FormData(event.currentTarget), 'description')
    update.mutate({ description }, { onSuccess: onClose })
  }

  return (
    <Dialog title={`Edit ${task.reference}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <TextAreaField
          label="Description"
          name="description"
          defaultValue={task.description}
          rows={8}
          maxLength={20_000}
          hint="Only managers can change the other fields."
          errors={errors.description}
        />
        <ErrorMessage error={update.error} />
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={update.isPending}>
            Save
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
