import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { NavLink, Outlet } from 'react-router-dom'
import { ROLES } from '../../auth/permissions'
import ErrorMessage from '../../components/ErrorMessage'
import Loading from '../../components/Loading'
import { fetchUsers } from '../../store/usersSlice'

export default function Users() {
  const dispatch = useDispatch()
  const { items, status, error } = useSelector((state) => state.users)

  useEffect(() => {
    const request = dispatch(fetchUsers())
    return () => request.abort()
  }, [dispatch])

  if (status === 'failed') return <ErrorMessage error={error} onRetry={() => dispatch(fetchUsers())} />
  if (!items.length) return <Loading />

  return (
    <div className="columns">
      <div className="panel table">
        <table>
          <thead><tr><th>Name</th><th>Role</th><th className="num">Projects</th></tr></thead>
          <tbody>
            {items.map((u) => (
              <tr key={u.id}>
                <td><NavLink to={String(u.id)}>{u.name}</NavLink></td>
                <td><span className={`role r-${u.role}`}>{ROLES[u.role]}</span></td>
                <td className="num">{u.projects}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Outlet context={items} />
    </div>
  )
}
