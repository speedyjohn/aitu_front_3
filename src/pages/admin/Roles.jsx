import { PERMISSIONS, ROLE_PERMISSIONS, ROLES } from '../../auth/permissions'

export default function Roles() {
  const roles = Object.keys(ROLES)
  return (
    <div className="panel table">
      <table>
        <thead><tr><th>Permission</th>{roles.map((r) => <th key={r}>{ROLES[r]}</th>)}</tr></thead>
        <tbody>
          {Object.entries(PERMISSIONS).map(([key, label]) => (
            <tr key={key}>
              <td>{label}</td>
              {roles.map((r) => <td key={r}>{ROLE_PERMISSIONS[r].includes(key) ? 'Yes' : '—'}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
