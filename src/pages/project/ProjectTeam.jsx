import { useOutletContext } from 'react-router-dom'
import { ROLES } from '../../auth/permissions'

export default function ProjectTeam() {
  const { members } = useOutletContext()
  return (
    <div className="panel table">
      <table>
        <thead><tr><th>Name</th><th>Role</th></tr></thead>
        <tbody>
          {members.map((m) => <tr key={m.id}><td>{m.name}</td><td>{ROLES[m.role]}</td></tr>)}
        </tbody>
      </table>
    </div>
  )
}
