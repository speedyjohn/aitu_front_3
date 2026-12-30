import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { ROLES } from '../auth/permissions'

export default function Forbidden({ message = 'You do not have permission to open this page' }) {
  const role = useSelector((state) => state.auth.user?.role)
  return (
    <div className="panel center" role="alert">
      <h2>403. Access denied</h2>
      <p>{message}.{role && ` Your role: ${ROLES[role]}.`}</p>
      <Link to="/projects">Go to projects</Link>
    </div>
  )
}
