import { useSelector } from 'react-redux'
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom'
import { canEditProject } from '../../auth/permissions'
import ProjectForm from '../../components/ProjectForm'
import Forbidden from '../Forbidden'

export default function EditProject() {
  const project = useOutletContext()
  const user = useSelector((state) => state.auth.user)
  const { state } = useLocation()
  const navigate = useNavigate()

  // The route guard checks the role. This check is about the owner of this project.
  if (!canEditProject(user, project)) return <Forbidden message="Only the manager of this project can edit it" />

  const close = () => navigate(`/projects/${project.id}`, { state })
  return <ProjectForm key={project.id} project={project} onSaved={close} onCancel={close} />
}
