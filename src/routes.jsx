import { lazy } from 'react'
import { Navigate } from 'react-router-dom'
import RequireAuth from './auth/RequireAuth'
import RequirePermission from './auth/RequirePermission'
import AppLayout from './components/AppLayout'
import RouteError from './components/RouteError'
import Login from './pages/Login'
import NotFound from './pages/NotFound'

const Projects = lazy(() => import('./pages/Projects'))
const NewProject = lazy(() => import('./pages/NewProject'))
const ProjectLayout = lazy(() => import('./pages/project/ProjectLayout'))
const ProjectOverview = lazy(() => import('./pages/project/ProjectOverview'))
const ProjectTasks = lazy(() => import('./pages/project/ProjectTasks'))
const ProjectTeam = lazy(() => import('./pages/project/ProjectTeam'))
const EditProject = lazy(() => import('./pages/project/EditProject'))
const Reports = lazy(() => import('./pages/Reports'))
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'))
const Users = lazy(() => import('./pages/admin/Users'))
const UserDetails = lazy(() => import('./pages/admin/UserDetails'))
const Roles = lazy(() => import('./pages/admin/Roles'))

export const routes = [
  { path: '/login', element: <Login />, errorElement: <RouteError /> },
  {
    path: '/',
    element: <RequireAuth />,
    errorElement: <RouteError />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <Navigate to="/projects" replace /> },
          { path: 'projects', element: <Projects /> },
          {
            element: <RequirePermission permission="projects:create" />,
            children: [{ path: 'projects/new', element: <NewProject /> }],
          },
          {
            path: 'projects/:projectId',
            element: <ProjectLayout />,
            children: [
              { index: true, element: <ProjectOverview /> },
              { path: 'tasks', element: <ProjectTasks /> },
              { path: 'team', element: <ProjectTeam /> },
              {
                element: <RequirePermission permission="projects:edit" />,
                children: [{ path: 'edit', element: <EditProject /> }],
              },
            ],
          },
          {
            element: <RequirePermission permission="reports:read" />,
            children: [{ path: 'reports', element: <Reports /> }],
          },
          {
            path: 'admin',
            element: <RequirePermission permission="users:manage" />,
            children: [
              {
                element: <AdminLayout />,
                children: [
                  { index: true, element: <Navigate to="users" replace /> },
                  {
                    path: 'users',
                    element: <Users />,
                    children: [{ path: ':userId', element: <UserDetails /> }],
                  },
                  { path: 'roles', element: <Roles /> },
                ],
              },
            ],
          },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
]
