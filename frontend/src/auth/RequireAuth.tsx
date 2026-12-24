import { Navigate, Outlet, useLocation } from 'react-router'
import { useIsSignedIn } from './session'

export function RequireAuth() {
  const isSignedIn = useIsSignedIn()
  const location = useLocation()
  if (!isSignedIn) return <Navigate to="/login" state={{ from: location }} replace />
  return <Outlet />
}
