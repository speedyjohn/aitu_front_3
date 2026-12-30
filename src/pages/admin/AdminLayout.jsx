import { Suspense } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import Loading from '../../components/Loading'

export default function AdminLayout() {
  return (
    <>
      <h2>Administration</h2>
      <nav className="tabs">
        <NavLink to="users">Users</NavLink>
        <NavLink to="roles">Roles and permissions</NavLink>
      </nav>
      <Suspense fallback={<Loading />}>
        <Outlet />
      </Suspense>
    </>
  )
}
