import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { mockServer, openApp } from './helpers'

const listCalls = (server) => server.calls.filter((c) => c.path.startsWith('/projects?'))

test('a guest is sent to login and returns to the requested page', async () => {
  mockServer()
  const { router } = openApp('/reports')
  await userEvent.click(await screen.findByRole('button', { name: 'Manager' }))
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
  await screen.findByText('Projects by status')
  expect(router.state.location.pathname).toBe('/reports')
})

test.each([
  ['user', '/reports', false],
  ['user', '/projects/new', false],
  ['user', '/admin/users', false],
  ['manager', '/admin/users', false],
  ['manager', '/admin/roles', false],
  ['manager', '/reports', true],
  ['manager', '/projects/1/edit', true],
  ['manager', '/projects/2/edit', false],
  ['admin', '/projects/2/edit', true],
  ['admin', '/admin/users/3', true],
])('%s opens %s: allowed = %s', async (role, path, allowed) => {
  const server = mockServer()
  openApp(path, server.tokenFor(role))
  if (allowed) {
    await screen.findByText(/Projects by status|Budget, \$|Login: user/)
    expect(screen.queryByText('403. Access denied')).toBeNull()
  } else {
    await screen.findByText('403. Access denied')
    expect(server.calls.some((c) => /reports|users/.test(c.path))).toBe(false)
  }
})

test('the menu depends on the role', async () => {
  const server = mockServer()
  openApp('/projects', server.tokenFor('user'))
  await screen.findByText(/^Found:/)
  expect(screen.queryByText('Reports')).toBeNull()
  expect(screen.queryByText('Admin')).toBeNull()
  expect(screen.queryByText('New project')).toBeNull()
})

test('typing sends one request and updates the URL', async () => {
  const server = mockServer()
  const { router } = openApp('/projects?status=Active', server.tokenFor('admin'))
  await screen.findByText(/^Found:/)
  const before = listCalls(server).length
  await userEvent.type(screen.getByRole('searchbox'), 'portal')
  await waitFor(() => expect(router.state.location.search).toBe('?status=Active&q=portal'))
  await screen.findByText(/^Found:/)
  expect(listCalls(server)).toHaveLength(before + 1)
})

test('filters are kept after opening a project, and tabs do not reload it', async () => {
  const server = mockServer()
  const { router } = openApp('/projects?q=portal', server.tokenFor('admin'))
  await userEvent.click(await screen.findByText('Billing Portal'))
  await userEvent.click(await screen.findByText(/^Tasks \(/))
  await userEvent.selectOptions(await screen.findByLabelText('Task status'), 'Done')
  await userEvent.click(screen.getByText(/^Team \(/))
  await screen.findByText('Role')
  expect(server.calls.filter((c) => c.path === '/projects/1')).toHaveLength(1)
  await userEvent.click(screen.getByText('← Back to projects'))
  expect(router.state.location.search).toBe('?q=portal')
  expect(await screen.findByRole('searchbox')).toHaveProperty('value', 'portal')
  expect(listCalls(server)).toHaveLength(1)
})

test('an error is shown and the request can be repeated', async () => {
  const server = mockServer()
  const token = server.tokenFor('admin')
  const { store } = openApp('/projects', token)
  await screen.findByText(/^Found:/)
  server.fetch.mockResolvedValueOnce({ ok: false, status: 500, json: async () => ({ message: 'Server is not available' }) })
  await userEvent.selectOptions(screen.getByLabelText('Status'), 'Active')
  await screen.findByText(/Server is not available/)
  await userEvent.click(screen.getByText('Try again'))
  await screen.findByText(/^Found:/)
  expect(store.getState().projects.query).toBe('status=Active')
})
