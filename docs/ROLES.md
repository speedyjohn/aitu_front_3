# Role and Permission Specification

The rules are defined once, in `src/auth/permissions.js`. The client uses them to choose what to show, and the server uses them to allow or reject each request.

## Roles

| Role | Purpose |
|---|---|
| Administrator | Manages all projects, users and roles |
| Manager | Creates projects, manages own projects, reads reports |
| Regular User | Works on assigned tasks in own projects |

## Permissions

| Permission | Administrator | Manager | Regular User |
|---|---|---|---|
| `projects:read` | Yes | Yes | Yes |
| `projects:read-all` | Yes | Yes | No |
| `projects:create` | Yes | Yes | No |
| `projects:edit` | Yes | Yes | No |
| `projects:edit-all` | Yes | No | No |
| `projects:delete` | Yes | No | No |
| `reports:read` | Yes | Yes | No |
| `users:manage` | Yes | No | No |

## Rules that depend on the data

- **View a project:** `projects:read-all`, or `projects:read` and the user is a member of the project.
- **Edit a project:** `projects:edit-all`, or `projects:edit` and the user is the manager of the project.
- **Change a task status:** the user can edit the project, or the task is assigned to the user.
- **Change a role:** `users:manage`, but not for the user's own account.

## Pages

| Page | Administrator | Manager | Regular User |
|---|---|---|---|
| `/projects` | All projects | All projects | Own projects |
| `/projects/:projectId`, `/tasks`, `/team` | All | All | Own projects |
| `/projects/new` | Yes | Yes | 403 |
| `/projects/:projectId/edit` | All | Own projects, others 403 | 403 |
| `/reports` | Yes | Yes | 403 |
| `/admin/users`, `/admin/users/:userId`, `/admin/roles` | Yes | 403 | 403 |

A visitor without a session is redirected to `/login` from every page.

## API

| Request | Rule | Error |
|---|---|---|
| Any request except `POST /login` | Valid token | 401 |
| `GET /projects` | Returns only visible projects | — |
| `GET /projects/:id` | View a project | 403 |
| `POST /projects` | `projects:create` | 403 |
| `PUT /projects/:id` | Edit a project | 403 |
| `DELETE /projects/:id` | `projects:delete` | 403 |
| `PATCH /tasks/:id` | Change a task status | 403 |
| `GET /reports` | `reports:read` | 403 |
| `GET /users`, `PATCH /users/:id` | `users:manage` | 403 |
