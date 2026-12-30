import { Suspense, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { NavLink, Outlet, ScrollRestoration } from 'react-router-dom'
import { getApiMode, setApiMode } from '../api/client'
import { can, ROLES } from '../auth/permissions'
import { logout } from '../store/authSlice'
import Loading from './Loading'

const LINKS = [
  { to: '/projects', label: 'Projects', permission: 'projects:read' },
  { to: '/reports', label: 'Reports', permission: 'reports:read' },
  { to: '/admin', label: 'Admin', permission: 'users:manage' },
]

export default function AppLayout() {
  const user = useSelector((state) => state.auth.user)
  const dispatch = useDispatch()
  const [mode, setMode] = useState(getApiMode)

  function changeMode(e) {
    setApiMode(e.target.value)
    setMode(e.target.value)
  }

  return (
    <div className="app">
      <header className="header">
        <h1>Project Manager</h1>
        <nav>
          {LINKS.filter((link) => can(user, link.permission)).map((link) => (
            <NavLink key={link.to} to={link.to}>{link.label}</NavLink>
          ))}
        </nav>
        <label className="mode">
          API
          <select value={mode} onChange={changeMode}>
            <option value="normal">normal</option>
            <option value="slow">slow</option>
            <option value="fail">failing</option>
          </select>
        </label>
        <span className="who">{user.name} <span className={`role r-${user.role}`}>{ROLES[user.role]}</span></span>
        <button onClick={() => dispatch(logout())}>Sign out</button>
      </header>
      <main>
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
      </main>
      <ScrollRestoration />
    </div>
  )
}
