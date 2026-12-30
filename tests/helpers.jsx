import { render } from '@testing-library/react'
import { Provider } from 'react-redux'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { vi } from 'vitest'
import { createApi } from '../server/api'
import { routes } from '../src/routes'
import { createStore } from '../src/store'
import { restoreSession } from '../src/store/authSlice'

const PASSWORDS = { admin: 'admin123', manager: 'manager123', user: 'user123' }

// Replaces fetch with the real API code. `delay(url)` sets the latency of each response.
export function mockServer(delay = () => 0) {
  const handle = createApi()
  const calls = []
  const fetch = vi.fn((url, { method, headers, body, signal }) => {
    const path = url.replace('/api', '')
    const call = { method, path, aborted: false }
    calls.push(call)
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        const result = handle({
          method,
          url: path,
          token: headers.Authorization?.replace('Bearer ', ''),
          body: body && JSON.parse(body),
        })
        resolve({ ok: result.status < 400, status: result.status, json: async () => structuredClone(result.body) })
      }, delay(path))
      signal?.addEventListener('abort', () => {
        call.aborted = true
        clearTimeout(timer)
        reject(new DOMException('Aborted', 'AbortError'))
      })
    })
  })
  vi.stubGlobal('fetch', fetch)
  const tokenFor = (login) =>
    handle({ method: 'POST', url: '/login', body: { login, password: PASSWORDS[login] } }).body.token
  return { handle, calls, fetch, tokenFor }
}

export function openApp(path, token) {
  const store = createStore(token)
  if (token) store.dispatch(restoreSession())
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<Provider store={store}><RouterProvider router={router} /></Provider>)
  return { store, router }
}
