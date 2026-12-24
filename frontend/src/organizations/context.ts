import { createContext, useContext } from 'react'
import type { Organization, User } from '../api/types'

interface OrganizationContextValue {
  organization: Organization
  user: User
}

export const OrganizationContext = createContext<OrganizationContextValue | null>(null)

/** The organization in the URL and the signed-in user, for pages inside the layout. */
export function useOrganization() {
  const value = useContext(OrganizationContext)
  if (!value) throw new Error('useOrganization needs OrganizationLayout above it')
  return {
    ...value,
    role: value.organization.role,
    apiPath: `/organizations/${value.organization.slug}`,
  }
}
