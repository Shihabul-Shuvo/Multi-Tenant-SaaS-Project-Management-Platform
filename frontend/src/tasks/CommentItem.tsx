import { useState, type FormEvent } from 'react'
import { ApiError } from '../api/client'
import type { Comment, Project, Task } from '../api/types'
import { textValue } from '../lib/forms'
import { canDeleteComment, canEditComment } from '../lib/permissions'
import { useOrganization } from '../organizations/context'
import { Person } from '../ui/Avatar'
import { Button } from '../ui/Button'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { ErrorMessage } from '../ui/feedback'
import { TextAreaField } from '../ui/Field'
import { PANEL } from '../ui/styles'
import { TimeAgo } from '../ui/TimeAgo'
import { useDeleteComment, useEditComment } from './api'

interface CommentItemProps {
  project: Project
  task: Task
  comment: Comment
}

export function CommentItem({ project, task, comment }: CommentItemProps) {
  const { role, user } = useOrganization()
  const [isEditing, setIsEditing] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const remove = useDeleteComment(task, comment)

  return (
    <li className={`p-3 ${PANEL}`}>
      <div className="mb-1.5 flex flex-wrap items-center gap-x-3">
        <span className="font-medium">
          <Person user={comment.author} fallback="Deleted user" />
        </span>
        <TimeAgo value={comment.created_at} />
        {!isEditing && (
          <div className="ml-auto flex">
            {canEditComment(project, comment, user.id) && (
              <Button variant="quiet" onClick={() => setIsEditing(true)}>
                Edit
              </Button>
            )}
            {canDeleteComment(role, project, comment, user.id) && (
              <Button variant="quiet" onClick={() => setIsDeleting(true)}>
                Delete
              </Button>
            )}
          </div>
        )}
      </div>
      {isEditing ? (
        <EditCommentForm task={task} comment={comment} onClose={() => setIsEditing(false)} />
      ) : (
        <p className="max-w-prose break-words whitespace-pre-wrap">{comment.body}</p>
      )}
      {isDeleting && (
        <ConfirmDialog
          title="Delete this comment?"
          message="This cannot be undone."
          confirmLabel="Delete comment"
          error={remove.error}
          isPending={remove.isPending}
          onConfirm={() => remove.mutate()}
          onClose={() => setIsDeleting(false)}
        />
      )}
    </li>
  )
}

interface EditCommentFormProps {
  task: Task
  comment: Comment
  onClose: () => void
}

function EditCommentForm({ task, comment, onClose }: EditCommentFormProps) {
  const edit = useEditComment(task, comment)
  const errors = edit.error instanceof ApiError ? edit.error.fields : {}

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const body = textValue(new FormData(event.currentTarget), 'body')
    edit.mutate(body, { onSuccess: onClose })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <TextAreaField
        label="Edit comment"
        name="body"
        defaultValue={comment.body}
        maxLength={5000}
        required
        autoFocus
        errors={errors.body}
      />
      <ErrorMessage error={edit.error} />
      <div className="flex gap-2">
        <Button type="submit" variant="primary" disabled={edit.isPending}>
          Save
        </Button>
        <Button onClick={onClose}>Cancel</Button>
      </div>
    </form>
  )
}
