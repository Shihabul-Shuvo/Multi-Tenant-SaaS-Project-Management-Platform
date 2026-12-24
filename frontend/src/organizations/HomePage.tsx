import { Navigate } from 'react-router'
import { signOut } from '../auth/session'
import { AuthCard } from '../auth/AuthCard'
import { Button } from '../ui/Button'
import { Loading, LoadError } from '../ui/feedback'
import { useOrganizations } from './api'
import { CreateOrganizationForm } from './CreateOrganizationForm'

export function HomePage() {
  const organizations = useOrganizations()

  if (organizations.isPending) return <Loading />
  if (organizations.isError) {
    return <LoadError error={organizations.error} onRetry={organizations.refetch} />
  }
  if (organizations.data.length > 0) {
    return <Navigate to={`/${organizations.data[0].slug}`} replace />
  }
  return (
    <AuthCard title="Create an organization">
      <p className="mb-4 text-muted">
        You are not in an organization yet. Create one, or open the link in an invitation email to
        join a team.
      </p>
      <CreateOrganizationForm
        cancelButton={
          <Button variant="quiet" onClick={() => signOut()}>
            Sign out
          </Button>
        }
      />
    </AuthCard>
  )
}
