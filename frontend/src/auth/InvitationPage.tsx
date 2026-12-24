import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { api } from '../api/client'
import { useApiMutation } from '../api/hooks'
import type { Organization } from '../api/types'
import { Button } from '../ui/Button'
import { ErrorMessage } from '../ui/feedback'
import { LINK } from '../ui/styles'
import { AuthCard } from './AuthCard'
import { signOut, useCurrentUser, useIsSignedIn } from './session'

export function InvitationPage() {
  const isSignedIn = useIsSignedIn()
  return (
    <AuthCard title="Join an organization">
      {isSignedIn ? <AcceptInvitation /> : <SignInFirst />}
    </AuthCard>
  )
}

function SignInFirst() {
  const state = { from: useLocation() }
  return (
    <>
      <p className="mb-4">
        You have been invited to an organization. Sign in with the email address that received the
        invitation, or create an account with it.
      </p>
      <p className="flex gap-4">
        <Link to="/login" state={state} className={LINK}>
          Sign in
        </Link>
        <Link to="/register" state={state} className={LINK}>
          Create an account
        </Link>
      </p>
    </>
  )
}

function AcceptInvitation() {
  const { token } = useParams()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const user = useCurrentUser()
  const accept = useApiMutation(() => api.post<Organization>('/invitations/accept/', { token }))

  return (
    <div className="space-y-4">
      {user.data && (
        <p>
          You are signed in as <strong className="font-semibold">{user.data.email}</strong>. The
          invitation must have been sent to this address.
        </p>
      )}
      <ErrorMessage error={accept.error} />
      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          disabled={accept.isPending}
          onClick={() =>
            accept.mutate(undefined, {
              onSuccess: (organization) => navigate(`/${organization.slug}`),
            })
          }
        >
          Accept invitation
        </Button>
        <Button onClick={() => signOut(pathname)}>Use another account</Button>
      </div>
      <p>
        <Link to="/" className={LINK}>
          Go to your organizations
        </Link>
      </p>
    </div>
  )
}
