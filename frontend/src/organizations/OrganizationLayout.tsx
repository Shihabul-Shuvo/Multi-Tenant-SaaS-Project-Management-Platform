import { Outlet, useParams } from 'react-router'
import { AccountMenu } from '../account/AccountMenu'
import { useCurrentUser } from '../auth/session'
import { NotificationsMenu } from '../notifications/NotificationsMenu'
import { Loading, LoadError } from '../ui/feedback'
import { NotFoundPage } from '../ui/NotFoundPage'
import { useOrganizations } from './api'
import { OrganizationContext } from './context'
import { MainNav } from './MainNav'
import { OrganizationSwitcher } from './OrganizationSwitcher'

export function OrganizationLayout() {
  const { orgSlug } = useParams()
  const organizations = useOrganizations()
  const user = useCurrentUser()

  if (organizations.isPending || user.isPending) return <Loading />
  if (!organizations.data) {
    return <LoadError error={organizations.error} onRetry={organizations.refetch} />
  }
  if (!user.data) return <LoadError error={user.error} onRetry={user.refetch} />

  const organization = organizations.data.find(({ slug }) => slug === orgSlug)
  if (!organization) return <NotFoundPage />

  return (
    // The key gives each organization its own component state.
    <OrganizationContext key={organization.id} value={{ organization, user: user.data }}>
      <a
        href="#main"
        className="sr-only z-30 rounded bg-surface px-3 py-2 focus:not-sr-only focus:absolute focus:m-2"
      >
        Skip to content
      </a>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 px-2 sm:h-14 sm:px-4">
          <div className="flex h-12 min-w-0 items-center">
            <OrganizationSwitcher current={organization} organizations={organizations.data} />
          </div>
          <MainNav />
          <div className="ml-auto flex items-center gap-1">
            <NotificationsMenu />
            <AccountMenu user={user.data} />
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-7xl px-4 py-5 sm:py-6">
        <Outlet />
      </main>
    </OrganizationContext>
  )
}
