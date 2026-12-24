import { describe, expect, it } from 'vitest'
import type { User } from '../api/types'
import {
  canDeleteComment,
  canDeleteProject,
  canEditComment,
  canManageOrganization,
  canManageProjects,
  canManageTasks,
  canProgressTask,
} from './permissions'

const me: User = { id: 1, email: 'me@example.com', full_name: 'Me' }
const colleague: User = { id: 2, email: 'colleague@example.com', full_name: 'Colleague' }

const active = { status: 'active' } as const
const archived = { status: 'archived' } as const

describe('organization and projects', () => {
  it('lets only admins manage the organization and delete projects', () => {
    expect(canManageOrganization('admin')).toBe(true)
    expect(canManageOrganization('manager')).toBe(false)
    expect(canDeleteProject('manager')).toBe(false)
  })

  it('lets managers but not members run projects', () => {
    expect(canManageProjects('manager')).toBe(true)
    expect(canManageProjects('member')).toBe(false)
  })
})

describe('tasks', () => {
  it('lets members progress only the tasks assigned to them', () => {
    expect(canProgressTask('member', active, { assignee: me }, me.id)).toBe(true)
    expect(canProgressTask('member', active, { assignee: colleague }, me.id)).toBe(false)
    expect(canProgressTask('member', active, { assignee: null }, me.id)).toBe(false)
  })

  it('lets managers progress any task', () => {
    expect(canProgressTask('manager', active, { assignee: colleague }, me.id)).toBe(true)
  })

  it('locks archived projects for every role', () => {
    expect(canManageTasks('admin', archived)).toBe(false)
    expect(canProgressTask('admin', archived, { assignee: me }, me.id)).toBe(false)
  })
})

describe('comments', () => {
  it('lets only the author edit a comment', () => {
    expect(canEditComment(active, { author: me }, me.id)).toBe(true)
    expect(canEditComment(active, { author: colleague }, me.id)).toBe(false)
  })

  it('lets the author and managers delete a comment', () => {
    expect(canDeleteComment('member', active, { author: me }, me.id)).toBe(true)
    expect(canDeleteComment('member', active, { author: colleague }, me.id)).toBe(false)
    expect(canDeleteComment('manager', active, { author: colleague }, me.id)).toBe(true)
    expect(canDeleteComment('manager', archived, { author: colleague }, me.id)).toBe(false)
  })
})
