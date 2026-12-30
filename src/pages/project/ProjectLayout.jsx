import { Suspense, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, NavLink, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom'
import { can, canEditProject } from '../../auth/permissions'
import ErrorMessage from '../../components/ErrorMessage'
import Loading from '../../components/Loading'
import Status from '../../components/Status'
import { deleteProject, fetchProject } from '../../store/projectSlice'

// Loads the project once. The nested tabs read it from the outlet context.
export default function ProjectLayout() {
  const { projectId } = useParams()
  const { state } = useLocation()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const user = useSelector((s) => s.auth.user)
  const { item: project, status, error } = useSelector((s) => s.project)
  const [deleteError, setDeleteError] = useState(null)
  const listUrl = `/projects${state?.search ?? ''}`

  useEffect(() => {
    const request = dispatch(fetchProject(projectId))
    return () => request.abort()
  }, [dispatch, projectId])

  async function remove() {
    if (!window.confirm(`Delete "${project.name}"?`)) return
    setDeleteError(null)
    try {
      await dispatch(deleteProject(project.id)).unwrap()
      navigate(listUrl, { replace: true })
    } catch (err) {
      setDeleteError(err)
    }
  }

  if (status === 'failed') return <ErrorMessage error={error} onRetry={() => dispatch(fetchProject(projectId))} />
  if (String(project?.id) !== projectId) return <Loading />

  return (
    <>
      <Link to={listUrl}>← Back to projects</Link>
      <div className="title">
        <h2>{project.name}</h2>
        <Status value={project.status} />
        {can(user, 'projects:delete') && <button className="danger" onClick={remove}>Delete</button>}
      </div>
      {deleteError && <ErrorMessage error={deleteError} />}
      <nav className="tabs">
        <NavLink to={`/projects/${projectId}`} end state={state}>Overview</NavLink>
        <NavLink to="tasks" state={state}>Tasks ({project.tasks.length})</NavLink>
        <NavLink to="team" state={state}>Team ({project.members.length})</NavLink>
        {canEditProject(user, project) && <NavLink to="edit" state={state}>Edit</NavLink>}
      </nav>
      <Suspense fallback={<Loading />}>
        <Outlet context={project} />
      </Suspense>
    </>
  )
}
