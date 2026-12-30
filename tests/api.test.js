// @vitest-environment node
import { beforeEach, expect, test } from 'vitest'
import { createApi } from '../server/api'

let call
const PROJECT = { name: 'Test project', status: 'Active', priority: 'High', budget: 100, deadline: '2027-05-01' }

beforeEach(() => {
  const handle = createApi()
  const login = (name, password) => handle({ method: 'POST', url: '/login', body: { login: name, password } }).body.token
  const tokens = {
    admin: login('admin', 'admin123'),
    manager: login('manager', 'manager123'),
    user: login('user', 'user123'),
    forged: '1.' + 'a'.repeat(64),
  }
  call = (role, method, url, body) => handle({ method, url, body, token: tokens[role] })
})

test('requests without a valid token get 401', () => {
  expect(call('nobody', 'GET', '/projects').status).toBe(401)
  expect(call('forged', 'GET', '/users').status).toBe(401)
})

test.each([
  ['GET', '/users', undefined, { admin: 200, manager: 403, user: 403 }],
  ['PATCH', '/users/5', { role: 'manager' }, { admin: 200, manager: 403, user: 403 }],
  ['GET', '/reports', undefined, { admin: 200, manager: 200, user: 403 }],
  ['POST', '/projects', PROJECT, { admin: 200, manager: 200, user: 403 }],
  // Project 1 belongs to this manager, project 2 belongs to another one.
  ['PUT', '/projects/1', PROJECT, { admin: 200, manager: 200, user: 403 }],
  ['PUT', '/projects/2', PROJECT, { admin: 200, manager: 403, user: 403 }],
  ['DELETE', '/projects/1', undefined, { manager: 403, user: 403, admin: 200 }],
])('%s %s follows the permission table', (method, url, body, expected) => {
  for (const [role, status] of Object.entries(expected)) {
    expect([role, call(role, method, url, body).status]).toEqual([role, status])
  }
})

test('a regular user sees only own projects', () => {
  const all = call('admin', 'GET', '/projects').body.total
  const own = call('user', 'GET', '/projects').body
  expect(own.total).toBeGreaterThan(0)
  expect(own.total).toBeLessThan(all)

  const statuses = Array.from({ length: all }, (_, i) => call('user', 'GET', `/projects/${i + 1}`).status)
  expect(statuses.filter((s) => s === 200)).toHaveLength(own.total)
  expect(statuses.filter((s) => s === 403)).toHaveLength(all - own.total)
})

test('a regular user can change only assigned tasks', () => {
  const results = { own: new Set(), other: new Set() }
  for (let id = 1; id <= 48; id++) {
    for (const task of call('admin', 'GET', `/projects/${id}`).body.tasks) {
      const { status } = call('user', 'PATCH', `/tasks/${task.id}`, { status: 'Done' })
      results[task.assigneeId === 3 ? 'own' : 'other'].add(status)
    }
  }
  expect([...results.own]).toEqual([200])
  expect([...results.other]).toEqual([403])
})

test('a role change works at once and own role is protected', () => {
  expect(call('admin', 'PATCH', '/users/3', { role: 'manager' }).status).toBe(200)
  expect(call('user', 'GET', '/reports').status).toBe(200)
  expect(call('admin', 'PATCH', '/users/1', { role: 'user' }).status).toBe(400)
})

test('filters, sorting and validation', () => {
  const { items } = call('admin', 'GET', '/projects?q=portal&status=Active&sort=budget').body
  expect(items.length).toBeGreaterThan(0)
  expect(items.every((p) => p.name.includes('Portal') && p.status === 'Active')).toBe(true)
  expect(items.map((p) => p.budget)).toEqual(items.map((p) => p.budget).sort((a, b) => b - a))
  expect(call('admin', 'POST', '/projects', { ...PROJECT, name: 'x' }).status).toBe(400)
  expect(JSON.stringify(call('admin', 'GET', '/users').body)).not.toContain('password')
})
