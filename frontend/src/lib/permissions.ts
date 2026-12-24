import type { Comment, Project, Role, Task } from '../api/types'

/**
 * These mirror the API's rules so the interface can hide what a role cannot do.
 * The API still checks every request.
 */
export function canManageOrganization(role: Role) {
  return role === 'admin'
}

export function canManageProjects(role: Role) {
  return role === 'admin' || role === 'manager'
}

export function canDeleteProject(role: Role) {
  return role === 'admin'
}

export function isReadOnly(project: Pick<Project, 'status'>) {
  return project.status === 'archived'
}

export function canManageTasks(role: Role, project: Pick<Project, 'status'>) {
  return canManageProjects(role) && !isReadOnly(project)
}

/** Members may change the status and description of tasks assigned to them. */
export function canProgressTask(
  role: Role,
  project: Pick<Project, 'status'>,
  task: Pick<Task, 'assignee'>,
  userId: number,
) {
  if (isReadOnly(project)) return false
  return canManageProjects(role) || task.assignee?.id === userId
}

export function canEditComment(
  project: Pick<Project, 'status'>,
  comment: Pick<Comment, 'author'>,
  userId: number,
) {
  return !isReadOnly(project) && comment.author?.id === userId
}

export function canDeleteComment(
  role: Role,
  project: Pick<Project, 'status'>,
  comment: Pick<Comment, 'author'>,
  userId: number,
) {
  return canEditComment(project, comment, userId) || canManageTasks(role, project)
}
