import { useMutation, useQueryClient, type InfiniteData } from '@tanstack/react-query'
import { api } from '../api/client'
import { useAll, useApiMutation, useOne, usePages } from '../api/hooks'
import type { Comment, Page, Task, TaskInput, TaskStatus } from '../api/types'
import { useOrganization } from '../organizations/context'
import { useProjectPath } from '../projects/api'

export interface TaskFilters {
  search: string
  assignee: string
  priority: string
}

export function useBoardTasks(projectKey: string, filters: TaskFilters) {
  return usePages<Task>(`${useProjectPath(projectKey)}/tasks/`, {
    ...filters,
    ordering: '-priority,number',
    page_size: 100,
  })
}

export function useMyTasks(statuses: TaskStatus[]) {
  const { apiPath } = useOrganization()
  return usePages<Task>(`${apiPath}/tasks/`, {
    assignee: 'me',
    status: statuses,
    ordering: 'due_date,-priority,number',
  })
}

export function useTask(projectKey: string, number: string) {
  return useOne<Task>(`${useProjectPath(projectKey)}/tasks/${number}/`)
}

export function useCreateTask(projectKey: string) {
  const path = useProjectPath(projectKey)
  return useApiMutation((input: Partial<TaskInput>) => api.post<Task>(`${path}/tasks/`, input))
}

export function useUpdateTask(task: Task) {
  const path = useProjectPath(task.project_key)
  return useApiMutation((input: Partial<TaskInput>) =>
    api.patch<Task>(`${path}/tasks/${task.number}/`, input),
  )
}

interface TaskMove {
  task: Task
  status: TaskStatus
}

/** Moves the card at once and puts it back if the server refuses. */
export function useMoveTask(projectKey: string) {
  const queryClient = useQueryClient()
  const tasksPath = `${useProjectPath(projectKey)}/tasks/`
  const boardQueries = { queryKey: ['pages', tasksPath] }

  function setCachedStatus(taskId: number, status: TaskStatus) {
    queryClient.setQueriesData<InfiniteData<Page<Task>>>(boardQueries, (data) => {
      if (!data) return data
      const pages = data.pages.map((page) => ({
        ...page,
        results: page.results.map((task) => (task.id === taskId ? { ...task, status } : task)),
      }))
      return { ...data, pages }
    })
  }

  return useMutation({
    mutationFn: ({ task, status }: TaskMove) =>
      api.patch<Task>(`${tasksPath}${task.number}/`, { status }),
    onMutate: async ({ task, status }) => {
      // A refetch that is already on its way would overwrite the move.
      await queryClient.cancelQueries(boardQueries)
      setCachedStatus(task.id, status)
    },
    onError: (_error, { task }) => setCachedStatus(task.id, task.status),
    onSettled: () => queryClient.invalidateQueries(),
  })
}

function useCommentsPath(task: Task) {
  return `${useProjectPath(task.project_key)}/tasks/${task.number}/comments/`
}

export function useComments(task: Task) {
  return useAll<Comment>(useCommentsPath(task))
}

export function useAddComment(task: Task) {
  const path = useCommentsPath(task)
  return useApiMutation((body: string) => api.post<Comment>(path, { body }))
}

export function useEditComment(task: Task, comment: Comment) {
  const path = useCommentsPath(task)
  return useApiMutation((body: string) => api.patch<Comment>(`${path}${comment.id}/`, { body }))
}

export function useDeleteComment(task: Task, comment: Comment) {
  const path = useCommentsPath(task)
  return useApiMutation(() => api.delete(`${path}${comment.id}/`))
}
