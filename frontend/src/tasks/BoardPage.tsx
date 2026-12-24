import { useParams } from 'react-router'
import { useProject } from '../projects/api'
import { Loading, LoadError } from '../ui/feedback'
import { Board } from './Board'
import { BoardHeader } from './BoardHeader'
import { useOrganization } from '../organizations/context'

export function BoardPage() {
  const { projectKey = '' } = useParams()
  const { organization } = useOrganization()
  const project = useProject(projectKey)

  if (project.isPending) return <Loading />
  if (!project.data) return <LoadError error={project.error} onRetry={project.refetch} />

  return (
    <>
      <title>{`${project.data.name} · ${organization.name}`}</title>
      <BoardHeader project={project.data} />
      <Board key={project.data.id} project={project.data} />
    </>
  )
}
