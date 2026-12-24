import { useState } from 'react'
import { useOrganization } from '../organizations/context'
import { useProjects } from '../projects/api'
import { ActivityFeed } from './ActivityFeed'

export function ActivityPage() {
  const { organization } = useOrganization()
  const projects = useProjects()
  const [projectKey, setProjectKey] = useState('')

  return (
    <div className="mx-auto max-w-4xl">
      <title>{`Activity · ${organization.name}`}</title>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">Activity</h1>
        <select
          aria-label="Project"
          value={projectKey}
          onChange={(event) => setProjectKey(event.target.value)}
          className="h-9 max-w-full rounded border border-line bg-surface px-2.5"
        >
          <option value="">All projects</option>
          {projects.data?.map((project) => (
            <option key={project.id} value={project.key}>
              {project.name}
            </option>
          ))}
        </select>
      </div>
      <ActivityFeed filters={{ project: projectKey }} />
    </div>
  )
}
