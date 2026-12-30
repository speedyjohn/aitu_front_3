import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { routes } from './routes'
import { createStore } from './store'
import { restoreSession } from './store/authSlice'
import './styles.css'

const TOKEN_KEY = 'token'
const store = createStore(sessionStorage.getItem(TOKEN_KEY))

store.subscribe(() => {
  const { token } = store.getState().auth
  if (token) sessionStorage.setItem(TOKEN_KEY, token)
  else sessionStorage.removeItem(TOKEN_KEY)
})

if (store.getState().auth.token) store.dispatch(restoreSession())

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <RouterProvider router={createBrowserRouter(routes)} />
    </Provider>
  </StrictMode>
)
