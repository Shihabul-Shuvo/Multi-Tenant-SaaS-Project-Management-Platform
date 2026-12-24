import { Link, useLocation } from 'react-router'

const LINKS = [
  { path: '', label: 'Projects' },
  { path: 'my-tasks', label: 'My tasks' },
  { path: 'activity', label: 'Activity' },
  { path: 'members', label: 'Members' },
]

export function MainNav() {
  const section = useLocation().pathname.split('/')[2] ?? ''
  // Boards and tasks live under /projects but belong to the project list.
  const current = section === 'projects' ? '' : section

  return (
    <nav
      aria-label="Main"
      className="order-last flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto sm:self-stretch"
    >
      {LINKS.map(({ path, label }) => (
        <Link
          key={path}
          to={path}
          aria-current={path === current || undefined}
          className="flex items-center border-b-2 border-transparent px-2 py-2 -outline-offset-2 whitespace-nowrap text-muted hover:text-ink aria-[current]:border-accent aria-[current]:font-medium aria-[current]:text-ink"
        >
          {label}
        </Link>
      ))}
    </nav>
  )
}
