import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { can, canEditProject, canUpdateTask, canViewProject, ROLES } from '../src/auth/permissions.js'
import { PAGE_SIZE, PRIORITIES, STATUSES, TASK_STATUSES } from '../src/constants.js'
import { createData } from './data.js'

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const SORTS = {
  name: (a, b) => a.name.localeCompare(b.name),
  deadline: (a, b) => a.deadline.localeCompare(b.deadline),
  budget: (a, b) => b.budget - a.budget,
}

export function createApi({ secret = randomBytes(32).toString('hex') } = {}) {
  const db = createData()

  const publicUser = ({ password, ...user }) => user
  const userName = (id) => db.users.find((u) => u.id === id)?.name
  const sign = (id) => createHmac('sha256', secret).update(String(id)).digest('hex')

  function authenticate(token) {
    const [id, signature = ''] = String(token ?? '').split('.')
    const expected = Buffer.from(sign(id))
    const actual = Buffer.from(signature)
    const valid = actual.length === expected.length && timingSafeEqual(actual, expected)
    const user = valid && db.users.find((u) => u.id === Number(id))
    if (!user) throw new HttpError(401, 'Please sign in again')
    return user
  }

  function requirePermission(allowed) {
    if (!allowed) throw new HttpError(403, 'You do not have permission for this action')
  }

  function findProject(id) {
    const project = db.projects.find((p) => p.id === Number(id))
    if (!project) throw new HttpError(404, 'Project not found')
    return project
  }

  function projectDetails(project) {
    return {
      ...project,
      managerName: userName(project.managerId),
      members: project.memberIds.map((id) => publicUser(db.users.find((u) => u.id === id))),
      tasks: db.tasks
        .filter((t) => t.projectId === project.id)
        .map((t) => ({ ...t, assigneeName: userName(t.assigneeId) })),
    }
  }

  function readProject(body) {
    const data = {
      name: String(body?.name ?? '').trim(),
      description: String(body?.description ?? '').trim(),
      status: body?.status,
      priority: body?.priority,
      budget: Number(body?.budget),
      deadline: String(body?.deadline ?? ''),
    }
    if (data.name.length < 3) throw new HttpError(400, 'Name must have at least 3 characters')
    if (!STATUSES.includes(data.status)) throw new HttpError(400, 'Unknown status')
    if (!PRIORITIES.includes(data.priority)) throw new HttpError(400, 'Unknown priority')
    if (!(data.budget >= 0)) throw new HttpError(400, 'Budget must be a positive number')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.deadline)) throw new HttpError(400, 'Deadline is required')
    return data
  }

  function login({ body }) {
    const user = db.users.find((u) => u.login === body?.login && u.password === body?.password)
    if (!user) throw new HttpError(400, 'Wrong login or password')
    return { token: `${user.id}.${sign(user.id)}`, user: publicUser(user) }
  }

  function listProjects({ user, query }) {
    const q = (query.get('q') ?? '').trim().toLowerCase()
    const status = query.get('status')
    const priority = query.get('priority')
    const found = db.projects
      .filter(
        (p) =>
          canViewProject(user, p) &&
          (!q || `${p.name} ${userName(p.managerId)}`.toLowerCase().includes(q)) &&
          (!status || p.status === status) &&
          (!priority || p.priority === priority)
      )
      .sort(SORTS[query.get('sort')] ?? SORTS.name)
    const pages = Math.max(1, Math.ceil(found.length / PAGE_SIZE))
    const page = Math.min(pages, Math.max(1, Math.floor(Number(query.get('page'))) || 1))
    return {
      items: found
        .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
        .map((p) => ({ ...p, managerName: userName(p.managerId) })),
      total: found.length,
      page,
      pages,
    }
  }

  function getProject({ user, params }) {
    const project = findProject(params[0])
    requirePermission(canViewProject(user, project))
    return projectDetails(project)
  }

  function createProject({ user, body }) {
    requirePermission(can(user, 'projects:create'))
    const id = Math.max(0, ...db.projects.map((p) => p.id)) + 1
    const project = { id, ...readProject(body), managerId: user.id, memberIds: [user.id] }
    db.projects.push(project)
    return projectDetails(project)
  }

  function updateProject({ user, params, body }) {
    const project = findProject(params[0])
    requirePermission(canEditProject(user, project))
    Object.assign(project, readProject(body))
    return projectDetails(project)
  }

  function deleteProject({ user, params }) {
    requirePermission(can(user, 'projects:delete'))
    const project = findProject(params[0])
    db.projects = db.projects.filter((p) => p !== project)
    db.tasks = db.tasks.filter((t) => t.projectId !== project.id)
    return { id: project.id }
  }

  function updateTask({ user, params, body }) {
    const task = db.tasks.find((t) => t.id === Number(params[0]))
    if (!task) throw new HttpError(404, 'Task not found')
    requirePermission(canUpdateTask(user, findProject(task.projectId), task))
    if (!TASK_STATUSES.includes(body?.status)) throw new HttpError(400, 'Unknown task status')
    task.status = body.status
    return { ...task, assigneeName: userName(task.assigneeId) }
  }

  function getReports({ user }) {
    requirePermission(can(user, 'reports:read'))
    const count = (list, key, values) =>
      values.map((label) => ({ label, value: list.filter((x) => x[key] === label).length }))
    return {
      projects: db.projects.length,
      budget: db.projects.reduce((sum, p) => sum + p.budget, 0),
      tasks: db.tasks.length,
      byStatus: count(db.projects, 'status', STATUSES),
      byPriority: count(db.projects, 'priority', PRIORITIES),
      byTask: count(db.tasks, 'status', TASK_STATUSES),
    }
  }

  function listUsers({ user }) {
    requirePermission(can(user, 'users:manage'))
    return db.users.map((u) => ({
      ...publicUser(u),
      projects: db.projects.filter((p) => p.memberIds.includes(u.id)).length,
    }))
  }

  function updateRole({ user, params, body }) {
    requirePermission(can(user, 'users:manage'))
    const target = db.users.find((u) => u.id === Number(params[0]))
    if (!target) throw new HttpError(404, 'User not found')
    if (target === user) throw new HttpError(400, 'You cannot change your own role')
    if (!Object.hasOwn(ROLES, body?.role ?? '')) throw new HttpError(400, 'Unknown role')
    target.role = body.role
    return publicUser(target)
  }

  const routes = [
    ['GET', /^\/me$/, ({ user }) => publicUser(user)],
    ['GET', /^\/projects$/, listProjects],
    ['POST', /^\/projects$/, createProject],
    ['GET', /^\/projects\/([1-9]\d*)$/, getProject],
    ['PUT', /^\/projects\/([1-9]\d*)$/, updateProject],
    ['DELETE', /^\/projects\/([1-9]\d*)$/, deleteProject],
    ['PATCH', /^\/tasks\/(\d+)$/, updateTask],
    ['GET', /^\/reports$/, getReports],
    ['GET', /^\/users$/, listUsers],
    ['PATCH', /^\/users\/(\d+)$/, updateRole],
  ]

  return function handle({ method, url, token, body }) {
    try {
      const { pathname, searchParams: query } = new URL(url, 'http://localhost')
      if (method === 'POST' && pathname === '/login') return { status: 200, body: login({ body }) }
      const user = authenticate(token)
      for (const [routeMethod, pattern, action] of routes) {
        const match = routeMethod === method && pathname.match(pattern)
        if (match) return { status: 200, body: action({ user, query, body, params: match.slice(1) }) }
      }
      throw new HttpError(404, 'Not found')
    } catch (error) {
      if (!(error instanceof HttpError)) throw error
      return { status: error.status, body: { message: error.message } }
    }
  }
}
