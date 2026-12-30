import { useSelector } from 'react-redux'
import { Outlet, useOutletContext } from 'react-router-dom'
import Forbidden from '../pages/Forbidden'
import { can } from './permissions'

export default function RequirePermission({ permission }) {
  const user = useSelector((state) => state.auth.user)
  // A guard may be placed between a layout and its page, so it passes the layout context on.
  const context = useOutletContext()
  return can(user, permission) ? <Outlet context={context} /> : <Forbidden />
}
