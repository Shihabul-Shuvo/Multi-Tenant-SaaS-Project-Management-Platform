import type { FormEvent } from 'react'
import { ApiError } from '../api/client'
import type { Project, Task } from '../api/types'
import { textValue } from '../lib/forms'
import { isReadOnly } from '../lib/permissions'
import { Button } from '../ui/Button'
import { ErrorMessage, Loading, LoadError } from '../ui/feedback'
import { TextAreaField } from '../ui/Field'
import { useAddComment, useComments } from './api'
import { CommentItem } from './CommentItem'

export function Comments({ project, task }: { project: Project; task: Task }) {
  const comments = useComments(task)

  return (
    <section aria-labelledby="comments-heading">
      <h2 id="comments-heading" className="mb-3 text-base font-semibold">
        Comments
      </h2>
      {comments.isPending && <Loading />}
      {comments.isError && <LoadError error={comments.error} onRetry={comments.refetch} />}
      {comments.data?.length === 0 && <p className="mb-4 text-muted">No comments yet.</p>}
      {comments.data && comments.data.length > 0 && (
        <ul className="mb-4 space-y-4">
          {comments.data.map((comment) => (
            <CommentItem key={comment.id} project={project} task={task} comment={comment} />
          ))}
        </ul>
      )}
      {!isReadOnly(project) && <AddCommentForm task={task} />}
    </section>
  )
}

function AddCommentForm({ task }: { task: Task }) {
  const add = useAddComment(task)
  const errors = add.error instanceof ApiError ? add.error.fields : {}

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    add.mutate(textValue(new FormData(form), 'body'), { onSuccess: () => form.reset() })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <TextAreaField
        label="Add a comment"
        name="body"
        rows={3}
        maxLength={5000}
        required
        errors={errors.body}
      />
      <ErrorMessage error={add.error} />
      <Button type="submit" variant="primary" disabled={add.isPending}>
        Comment
      </Button>
    </form>
  )
}
