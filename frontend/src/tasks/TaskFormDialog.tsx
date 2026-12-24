import type { FormEvent } from 'react'
import { ApiError } from '../api/client'
import type { Priority, Task, TaskInput } from '../api/types'
import { dateValue, textValue } from '../lib/forms'
import { PRIORITY_LABELS } from '../lib/labels'
import { useProjectMembers } from '../projects/api'
import { Button } from '../ui/Button'
import { Dialog, DialogActions } from '../ui/Dialog'
import { ErrorMessage } from '../ui/feedback'
import { SelectField, TextAreaField, TextField } from '../ui/Field'

type TaskFormInput = Omit<TaskInput, 'status'>

interface TaskFormDialogProps {
  title: string
  submitLabel: string
  projectKey: string
  task?: Task
  error: Error | null
  isPending: boolean
  onSubmit: (input: TaskFormInput) => void
  onClose: () => void
}

export function TaskFormDialog({
  title,
  submitLabel,
  projectKey,
  task,
  error,
  isPending,
  onSubmit,
  onClose,
}: TaskFormDialogProps) {
  const members = useProjectMembers(projectKey)
  const formerMember =
    task?.assignee && members.data?.every(({ user }) => user.id !== task.assignee?.id)
      ? task.assignee
      : null
  const errors = error instanceof ApiError ? error.fields : {}

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const assigneeId = Number(textValue(form, 'assignee_id')) || null
    onSubmit({
      title: textValue(form, 'title'),
      description: textValue(form, 'description'),
      priority: Number(textValue(form, 'priority')) as Priority,
      // The API rejects a former member, even when the field did not change.
      ...(assigneeId !== (task?.assignee?.id ?? null) && { assignee_id: assigneeId }),
      due_date: dateValue(form, 'due_date'),
    })
  }

  return (
    <Dialog title={title} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <TextField
          label="Title"
          name="title"
          defaultValue={task?.title}
          maxLength={200}
          required
          errors={errors.title}
        />
        <TextAreaField
          label="Description"
          name="description"
          defaultValue={task?.description}
          rows={6}
          maxLength={20_000}
          errors={errors.description}
        />
        <SelectField
          // The select only applies its default once the options exist.
          key={members.data ? 'loaded' : 'loading'}
          label="Assignee"
          name="assignee_id"
          defaultValue={task?.assignee?.id ?? ''}
          errors={errors.assignee_id}
        >
          <option value="">Unassigned</option>
          {formerMember && (
            <option value={formerMember.id}>{formerMember.full_name} (left the project)</option>
          )}
          {members.data?.map(({ user }) => (
            <option key={user.id} value={user.id}>
              {user.full_name}
            </option>
          ))}
        </SelectField>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Priority"
            name="priority"
            defaultValue={task?.priority ?? 2}
            errors={errors.priority}
          >
            {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Due date"
            name="due_date"
            type="date"
            defaultValue={task?.due_date ?? ''}
            errors={errors.due_date}
          />
        </div>
        <ErrorMessage error={error ?? members.error} />
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={isPending || !members.data}>
            {submitLabel}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
