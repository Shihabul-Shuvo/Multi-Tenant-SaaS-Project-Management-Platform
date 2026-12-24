import { Link } from 'react-router'
import { LINK } from './styles'

export function NotFoundPage() {
  return (
    <div className="py-16 text-center">
      <title>Page not found</title>
      <h1 className="mb-2 text-lg font-semibold">Page not found</h1>
      <Link to="/" className={LINK}>
        Go to your projects
      </Link>
    </div>
  )
}
