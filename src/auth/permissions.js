// Shared by the client (what to show) and the server (what to allow).
export const ROLES = {
  admin: 'Administrator',
  manager: 'Manager',
  user: 'Regular User',
}

export const PERMISSIONS = {
  'projects:read': 'View projects',
  'projects:read-all': 'View projects of other teams',
  'projects:create': 'Create projects',
  'projects:edit': 'Edit projects',
  'projects:edit-all': 'Edit projects of other managers',
  'projects:delete': 'Delete projects',
  'reports:read': 'View reports',
  'users:manage': 'Manage users and roles',
}

export const ROLE_PERMISSIONS = {
  admin: Object.keys(PERMISSIONS),
  manager: ['projects:read', 'projects:read-all', 'projects:create', 'projects:edit', 'reports:read'],
  user: ['projects:read'],
}

export function can(user, permission) {
  return Boolean(user && ROLE_PERMISSIONS[user.role]?.includes(permission))
}

export function canViewProject(user, project) {
  return can(user, 'projects:read-all') || (can(user, 'projects:read') && project.memberIds.includes(user.id))
}

export function canEditProject(user, project) {
  return can(user, 'projects:edit-all') || (can(user, 'projects:edit') && project.managerId === user.id)
}

export function canUpdateTask(user, project, task) {
  return canEditProject(user, project) || (canViewProject(user, project) && task.assigneeId === user.id)
}
