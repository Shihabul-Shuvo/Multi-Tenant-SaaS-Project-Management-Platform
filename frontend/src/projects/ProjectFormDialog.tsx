import type { FormEvent, ReactNode } from 'react'
import { ApiError } from '../api/client'
import type { Project, ProjectStatus } from '../api/types'
import { dateValue, textValue } from '../lib/forms'
import { PROJECT_STATUS_LABELS } from '../lib/labels'
import { Button } from '../ui/Button'
import { Dialog, DialogActions } from '../ui/Dialog'
import { ErrorMessage } from '../ui/feedback'
import { SelectField, TextAreaField, TextField } from '../ui/Field'
import { useSaveProject } from './api'

interface ProjectFormDialogProps {
  project?: Project
  deleteButton?: ReactNode
  onClose: () => void
  onSaved?: (project: Project) => void
}

export function ProjectFormDialog({
  project,
  deleteButton,
  onClose,
  onSaved,
}: ProjectFormDialogProps) {
  const save = useSaveProject(project)
  const errors = save.error instanceof ApiError ? save.error.fields : {}

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    save.mutate(
      {
        // The key cannot change once the project exists.
        key: project ? undefined : textValue(form, 'key').toUpperCase(),
        name: textValue(form, 'name'),
        description: textValue(form, 'description'),
        status: textValue(form, 'status') as ProjectStatus,
        start_date: dateValue(form, 'start_date'),
        due_date: dateValue(form, 'due_date'),
      },
      {
        onSuccess: (saved) => {
          onClose()
          onSaved?.(saved)
        },
      },
    )
  }

  return (
    <Dialog title={project ? 'Project settings' : 'New project'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <TextField
          label="Name"
          name="name"
          defaultValue={project?.name}
          maxLength={120}
          required
          errors={errors.name}
        />
        {!project && (
          <TextField
            label="Key"
            name="key"
            pattern="[A-Za-z][A-Za-z0-9]{1,9}"
            title="2 to 10 letters or digits, starting with a letter"
            maxLength={10}
            required
            autoCapitalize="characters"
            hint="Used in task references, for example WEB in WEB-12. It cannot change later."
            errors={errors.key}
          />
        )}
        <TextAreaField
          label="Description"
          name="description"
          defaultValue={project?.description}
          rows={3}
          maxLength={10_000}
          errors={errors.description}
        />
        <SelectField
          label="Status"
          name="status"
          defaultValue={project?.status ?? 'active'}
          hint="Archived projects are read-only."
          errors={errors.status}
        >
          {Object.entries(PROJECT_STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Start date"
            name="start_date"
            type="date"
            defaultValue={project?.start_date ?? ''}
            errors={errors.start_date}
          />
          <TextField
            label="Due date"
            name="due_date"
            type="date"
            defaultValue={project?.due_date ?? ''}
            errors={errors.due_date}
          />
        </div>
        <ErrorMessage error={save.error} />
        <DialogActions>
          {deleteButton}
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={save.isPending}>
            {project ? 'Save' : 'Create project'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
