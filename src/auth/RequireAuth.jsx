import { useDispatch, useSelector } from 'react-redux'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import ErrorMessage from '../components/ErrorMessage'
import Loading from '../components/Loading'
import { restoreSession } from '../store/authSlice'

export default function RequireAuth() {
  const { user, status, error, loggedOut } = useSelector((state) => state.auth)
  const dispatch = useDispatch()
  const location = useLocation()

  if (status === 'checking') return <Loading text="Checking session…" />
  if (status === 'error') return <ErrorMessage error={error} onRetry={() => dispatch(restoreSession())} />
  if (!user) return <Navigate to="/login" replace state={loggedOut ? null : { from: location }} />
  return <Outlet />
}
