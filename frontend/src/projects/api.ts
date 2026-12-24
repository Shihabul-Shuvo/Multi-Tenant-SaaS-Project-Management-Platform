import { api } from '../api/client'
import { useAll, useApiMutation, useOne } from '../api/hooks'
import type { Project, ProjectMember, ProjectStats, ProjectStatus } from '../api/types'
import { useOrganization } from '../organizations/context'

export interface ProjectInput {
  key?: string
  name: string
  description: string
  status: ProjectStatus
  start_date: string | null
  due_date: string | null
}

export function useProjectPath(projectKey: string) {
  return `${useOrganization().apiPath}/projects/${projectKey}`
}

export function useProjects() {
  const { apiPath } = useOrganization()
  return useAll<Project>(`${apiPath}/projects/`, { ordering: 'name' })
}

export function useProject(projectKey: string) {
  return useOne<Project>(`${useProjectPath(projectKey)}/`)
}

export function useProjectStats(projectKey: string) {
  return useOne<ProjectStats>(`${useProjectPath(projectKey)}/stats/`)
}

/** Updates the given project, or creates one when there is none. */
export function useSaveProject(project?: Project) {
  const { apiPath } = useOrganization()
  return useApiMutation((input: ProjectInput) =>
    project
      ? api.patch<Project>(`${apiPath}/projects/${project.key}/`, input)
      : api.post<Project>(`${apiPath}/projects/`, input),
  )
}

export function useProjectMembers(projectKey: string) {
  return useAll<ProjectMember>(`${useProjectPath(projectKey)}/members/`)
}

export function useAddProjectMember(projectKey: string) {
  const path = useProjectPath(projectKey)
  return useApiMutation((userId: number) =>
    api.post<ProjectMember>(`${path}/members/`, { user_id: userId }),
  )
}

export function useRemoveProjectMember(projectKey: string) {
  const path = useProjectPath(projectKey)
  return useApiMutation((memberId: number) => api.delete(`${path}/members/${memberId}/`))
}
