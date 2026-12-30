import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useOutletContext, useParams } from 'react-router-dom'
import { ROLES } from '../../auth/permissions'
import ErrorMessage from '../../components/ErrorMessage'
import { changeRole } from '../../store/usersSlice'

function RoleForm({ user }) {
  const dispatch = useDispatch()
  const isSelf = useSelector((state) => state.auth.user.id === user.id)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  async function change(e) {
    setSaving(true)
    setError(null)
    try {
      await dispatch(changeRole({ id: user.id, role: e.target.value })).unwrap()
    } catch (err) {
      setError(err)
    }
    setSaving(false)
  }

  return (
    <div className="panel form">
      <h3>{user.name}</h3>
      <p className="muted">Login: {user.login}</p>
      <label>
        Role
        <select value={user.role} onChange={change} disabled={saving || isSelf}>
          {Object.entries(ROLES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      {isSelf && <p className="muted">You cannot change your own role.</p>}
      {error && <ErrorMessage error={error} />}
    </div>
  )
}

export default function UserDetails() {
  const { userId } = useParams()
  const user = useOutletContext().find((u) => String(u.id) === userId)
  return user ? <RoleForm key={user.id} user={user} /> : <div className="panel">User not found</div>
}
