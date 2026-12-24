import { api } from '../api/client'
import { useAll, useApiMutation } from '../api/hooks'
import type { CreatedInvitation, Invitation, Membership, Organization, Role } from '../api/types'
import { useOrganization } from './context'

export function useOrganizations() {
  return useAll<Organization>('/organizations/')
}

export function useCreateOrganization() {
  return useApiMutation((name: string) => api.post<Organization>('/organizations/', { name }))
}

export function useRenameOrganization() {
  const { apiPath } = useOrganization()
  return useApiMutation((name: string) => api.patch<Organization>(`${apiPath}/`, { name }))
}

export function useMembers() {
  const { apiPath } = useOrganization()
  return useAll<Membership>(`${apiPath}/members/`)
}

export function useChangeRole(membership: Membership) {
  const { apiPath } = useOrganization()
  return useApiMutation((role: Role) =>
    api.patch<Membership>(`${apiPath}/members/${membership.id}/`, { role }),
  )
}

export function useInvitations() {
  const { apiPath } = useOrganization()
  return useAll<Invitation>(`${apiPath}/invitations/`)
}

export function useInvite() {
  const { apiPath } = useOrganization()
  return useApiMutation((input: { email: string; role: Role }) =>
    api.post<CreatedInvitation>(`${apiPath}/invitations/`, input),
  )
}

export function useRevokeInvitation(invitation: Invitation) {
  const { apiPath } = useOrganization()
  return useApiMutation(() => api.delete(`${apiPath}/invitations/${invitation.id}/`))
}
