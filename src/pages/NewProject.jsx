import { useNavigate } from 'react-router-dom'
import ProjectForm from '../components/ProjectForm'

export default function NewProject() {
  const navigate = useNavigate()
  return (
    <>
      <h2>New project</h2>
      <ProjectForm
        onSaved={(project) => navigate(`/projects/${project.id}`, { replace: true })}
        onCancel={() => navigate('/projects')}
      />
    </>
  )
}
