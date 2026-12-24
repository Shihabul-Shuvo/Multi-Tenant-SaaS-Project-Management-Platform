export type Role = 'admin' | 'manager' | 'member'
export type ProjectStatus = 'active' | 'on_hold' | 'completed' | 'archived'
export type TaskStatus = 'todo' | 'in_progress' | 'in_review' | 'done'
export type Priority = 1 | 2 | 3 | 4

export interface Page<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export interface Tokens {
  access: string
  refresh: string
}

export interface User {
  id: number
  email: string
  full_name: string
}

export interface Organization {
  id: number
  name: string
  slug: string
  role: Role
  created_at: string
}

export interface Membership {
  id: number
  user: User
  role: Role
  created_at: string
}

export interface Invitation {
  id: number
  email: string
  role: Role
  invited_by: User
  expires_at: string
  created_at: string
}

export interface CreatedInvitation extends Invitation {
  url: string
}

export interface Project {
  id: number
  key: string
  name: string
  description: string
  status: ProjectStatus
  start_date: string | null
  due_date: string | null
  created_by: User | null
  task_count: number
  done_count: number
  created_at: string
  updated_at: string
}

export interface ProjectMember {
  id: number
  user: User
  created_at: string
}

export interface ProjectStats {
  total: number
  overdue: number
  unassigned: number
  by_status: Record<TaskStatus, number>
}

export interface Task {
  id: number
  number: number
  reference: string
  project_key: string
  title: string
  description: string
  status: TaskStatus
  priority: Priority
  assignee: User | null
  reporter: User | null
  due_date: string | null
  completed_at: string | null
  comment_count: number
  created_at: string
  updated_at: string
}

export interface TaskInput {
  title: string
  description: string
  status: TaskStatus
  priority: Priority
  assignee_id?: number | null
  due_date: string | null
}

export interface Comment {
  id: number
  author: User | null
  body: string
  created_at: string
  updated_at: string
}

export type ActivityVerb =
  | 'member_invited'
  | 'member_joined'
  | 'member_removed'
  | 'member_role_changed'
  | 'project_created'
  | 'project_updated'
  | 'project_deleted'
  | 'project_member_added'
  | 'project_member_removed'
  | 'task_created'
  | 'task_updated'
  | 'task_deleted'
  | 'task_commented'

export type ChangeValue = string | number | null

export interface Activity {
  id: number
  verb: ActivityVerb
  actor: User | null
  target: string
  project_key: string | null
  task_number: number | null
  changes: Record<string, [ChangeValue, ChangeValue]>
  created_at: string
}

export interface Notification {
  id: number
  kind: 'assigned' | 'status_changed' | 'commented' | 'due_soon'
  message: string
  project_key: string
  task_number: number
  read_at: string | null
  created_at: string
}
