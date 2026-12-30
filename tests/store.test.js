import { expect, test } from 'vitest'
import { createStore } from '../src/store'
import { logout } from '../src/store/authSlice'
import { fetchProjects } from '../src/store/projectsSlice'
import { mockServer } from './helpers'

test('a slow old response does not replace a newer one', async () => {
  const server = mockServer((path) => (path.includes('q=audit') ? 60 : 5))
  const store = createStore(server.tokenFor('admin'))
  await Promise.all([store.dispatch(fetchProjects('q=audit')), store.dispatch(fetchProjects('q=portal'))])
  const { items, query, status } = store.getState().projects
  expect(status).toBe('succeeded')
  expect(query).toBe('q=portal')
  expect(items.every((p) => p.name.includes('Portal'))).toBe(true)
})

test('an aborted request is cancelled and is not an error', async () => {
  const server = mockServer(() => 50)
  const store = createStore(server.tokenFor('admin'))
  const request = store.dispatch(fetchProjects(''))
  request.abort()
  await request
  expect(server.calls[0].aborted).toBe(true)
  expect(store.getState().projects).toMatchObject({ status: 'idle', error: null })
})

test('the same query is not requested twice while the cache is fresh', async () => {
  const server = mockServer()
  const store = createStore(server.tokenFor('admin'))
  await store.dispatch(fetchProjects('q=portal'))
  await store.dispatch(fetchProjects('q=portal'))
  expect(server.calls).toHaveLength(1)
})

test('a network failure is saved as an error', async () => {
  const server = mockServer()
  const store = createStore(server.tokenFor('admin'))
  server.fetch.mockRejectedValueOnce(new TypeError('Failed to fetch'))
  await store.dispatch(fetchProjects(''))
  expect(store.getState().projects).toMatchObject({ status: 'failed', error: { status: 0 } })
})

test('401 ends the session', async () => {
  mockServer()
  const store = createStore('1.expired')
  await store.dispatch(fetchProjects(''))
  expect(store.getState().auth).toMatchObject({ token: null, status: 'anonymous' })
})

test('sign out clears data, and a late response does not bring it back', async () => {
  const server = mockServer(() => 20)
  const store = createStore(server.tokenFor('admin'))
  await store.dispatch(fetchProjects(''))
  const late = store.dispatch(fetchProjects('q=portal'))
  store.dispatch(logout())
  await late
  expect(store.getState().projects).toMatchObject({ items: [], query: null, status: 'idle' })
})
