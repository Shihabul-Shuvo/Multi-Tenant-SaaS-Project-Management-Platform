import { Route, Routes } from 'react-router'
import { ActivityPage } from './activity/ActivityPage'
import { InvitationPage } from './auth/InvitationPage'
import { LoginPage } from './auth/LoginPage'
import { RegisterPage } from './auth/RegisterPage'
import { RequireAuth } from './auth/RequireAuth'
import { HomePage } from './organizations/HomePage'
import { MembersPage } from './organizations/MembersPage'
import { OrganizationLayout } from './organizations/OrganizationLayout'
import { ProjectListPage } from './projects/ProjectListPage'
import { BoardPage } from './tasks/BoardPage'
import { MyTasksPage } from './tasks/MyTasksPage'
import { TaskPage } from './tasks/TaskPage'
import { NotFoundPage } from './ui/NotFoundPage'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/invitations/:token" element={<InvitationPage />} />
      <Route element={<RequireAuth />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/:orgSlug" element={<OrganizationLayout />}>
          <Route index element={<ProjectListPage />} />
          <Route path="projects/:projectKey" element={<BoardPage />} />
          <Route path="projects/:projectKey/tasks/:number" element={<TaskPage />} />
          <Route path="my-tasks" element={<MyTasksPage />} />
          <Route path="activity" element={<ActivityPage />} />
          <Route path="members" element={<MembersPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  )
}
