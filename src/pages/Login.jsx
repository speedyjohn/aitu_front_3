import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Navigate, useLocation } from 'react-router-dom'
import ErrorMessage from '../components/ErrorMessage'
import { login } from '../store/authSlice'

const DEMO = [
  { label: 'Administrator', login: 'admin', password: 'admin123' },
  { label: 'Manager', login: 'manager', password: 'manager123' },
  { label: 'Regular User', login: 'user', password: 'user123' },
]

export default function Login() {
  const dispatch = useDispatch()
  const location = useLocation()
  const user = useSelector((state) => state.auth.user)
  const [form, setForm] = useState({ login: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  if (user) return <Navigate to={location.state?.from ?? '/projects'} replace />

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      await dispatch(login(form)).unwrap()
    } catch (err) {
      setError(err)
      setLoading(false)
    }
  }

  return (
    <form className="panel login" onSubmit={submit}>
      <h1>Project Manager</h1>
      <label>Login<input name="login" value={form.login} onChange={change} autoComplete="username" required /></label>
      <label>
        Password
        <input name="password" type="password" value={form.password} onChange={change} autoComplete="current-password" required />
      </label>
      {error && <ErrorMessage error={error} />}
      <button className="primary" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
      <div className="demo">
        <span className="muted">Demo accounts:</span>
        {DEMO.map(({ label, ...values }) => (
          <button key={label} type="button" onClick={() => setForm(values)}>{label}</button>
        ))}
      </div>
    </form>
  )
}
