# Technical Report: Reactive Data Processing, Nested Routing and Role-Based Access Control in a React Application

## 1. Introduction

The goal of this work was to build a frontend application that loads data asynchronously, has nested navigation and gives each user role access only to its own features.

The application is a project management system. It has a searchable list of projects, a project page with tabs, reports and an administration section. There are three roles: Administrator, Manager and Regular User.

The React option of the assignment was chosen. The stack is React 19, Redux Toolkit, React Router 7 and Vite. The API is a small HTTP server that runs inside Vite. It checks tokens and permissions and answers with a random delay of 200–900 ms, so responses can arrive in the wrong order, as in a real network. The data is generated and stored in memory.

## 2. Reactive Approach

### 2.1 Data flow

The project list works as a one-way chain, where each step reacts to the previous one:

1. The user types in the search field or changes a filter.
2. After a debounce, the new value is written to the URL query string.
3. The page reads the query string and dispatches the `fetchProjects` thunk.
4. The thunk changes the Redux state to loading, then to success or error.
5. Components subscribed to that state render again.

The URL is the only source of truth for the filters. They are not copied to Redux, so the URL and the store cannot disagree. The search field keeps its own text only while the user is typing.

### 2.2 Why Redux Toolkit

`createAsyncThunk` creates the `pending`, `fulfilled` and `rejected` actions for each request, gives each request an id and provides an abort signal. These are the parts needed to handle request states and race conditions. The store also lets nested pages share loaded data.

The same ideas exist in RxJS, which the Angular option uses:

| RxJS | This project |
|---|---|
| `BehaviorSubject` | Redux store and `useSelector` |
| `debounceTime(300)` | `setTimeout` with cleanup in an effect |
| `switchMap` | `abort()` in the effect cleanup and a request id check |
| `catchError` | `rejectWithValue` and the `rejected` action |
| `distinctUntilChanged` | The effect depends on the query string, so equal values do not start it |

RxJS describes such a chain more briefly. Redux Toolkit needs more code for it, but every step is a visible action in Redux DevTools.

## 3. Asynchronous Requests

### 3.1 Request states

All thunks are created by one helper, `createApiThunk`. It adds the token and the abort signal, and turns every failure into the same object: `{ status, message }`. A second helper, `trackRequest`, adds the reducers for the states:

| State | What the user sees |
|---|---|
| `idle` | Nothing was requested, or the request was cancelled |
| `loading` | A loading message on the first load. Later the old rows stay on the screen, dimmed |
| `succeeded` | Data, or "Nothing found" |
| `failed` | The error message and a "Try again" button |

### 3.2 Error handling

| Error | Reaction |
|---|---|
| No connection | "Cannot connect to the server" and "Try again" |
| 400 | The message is shown inside the form, and the entered data is kept |
| 401 | The session is removed from the store, and the guard opens the login page |
| 403 | The "Access denied" page |
| 404 | "Project not found" |
| 500 | The server message and "Try again" |
| Cancelled request | Not an error, nothing is shown |
| A lazy page failed to load | The router error page with a "Reload" button |

The header has an API switch with the values normal, slow and failing. It exists only to demonstrate the loading and error states.

![Error state with the option to repeat the request](screenshots/error.png)

## 4. Race Conditions and Redundant Requests

### 4.1 Race conditions

**Search responses in the wrong order.** The user types "aud", then "audit". If the response for "aud" is slower, it could replace the correct result. There are two protections:

- When the query changes, the effect cleanup aborts the previous request. The browser closes the connection.
- The reducer stores the id of the latest request and ignores responses with a different id. This also works if a response arrives just before the abort.

**Switching between projects.** The project page uses the same protection. When a different project starts loading, the previous one is removed from the store, so its data is never shown under the wrong URL.

**Sign out during a request.** A late response could put the data of the previous user back into the store. On sign out the whole store is reset, including the request id, so the late response is ignored.

**Typing and changing a filter at the same time.** If the filter changes before the debounce ends, the timer starts again with the new URL parameters. Neither change is lost.

**Not solved: two users edit one project.** The last save wins. A real system would send a version number and answer 409 if the project has changed since it was opened.

### 4.2 Redundant requests

| Source | Solution | Result |
|---|---|---|
| A request for each letter | Debounce of 300 ms | Typing "portal" sends 1 request instead of 6 |
| Return to the same list | The last result is reused for 30 seconds | Back from a project sends no list request |
| Each tab loads the project | `ProjectLayout` loads it once and passes it to the tabs | Switching tabs sends no requests |
| Pages without permission | The guard works before the page is loaded | No request and no page code are loaded |

The cached list becomes invalid after a project is created, edited or deleted. The cost of the cache is that changes made by other users can appear up to 30 seconds late.

In development, React Strict Mode mounts components twice, so the Network tab shows one cancelled request on each page. This does not happen in the production build.

## 5. Routing

### 5.1 Route tree

![Routing architecture](docs/routing.png)

All routes are described in one file, `src/routes.jsx`. Guards and layouts are ordinary parent routes that render an `Outlet`, so one guard protects everything inside it.

### 5.2 Decisions

- **Nested layouts.** `AppLayout` contains the header and the menu. `ProjectLayout` and `AdminLayout` add tabs. The user list is also a layout: `/admin/users/3` shows the user next to the list.
- **Dynamic parameters.** `:projectId` and `:userId` select the record. Unknown values show a "not found" message.
- **Query string.** The list uses `q`, `status`, `priority`, `sort` and `page`. A filtered list can be reloaded, bookmarked or sent as a link. Changing a filter resets the page number.
- **Browser history.** Selecting a filter adds a history entry. Typing replaces the current one, so the Back button does not go through every version of the search text.
- **Preserved state.** A link to a project carries the list filters in the location state, and the tabs pass it on. "Back to projects" opens the same filtered list. After login, the user returns to the page that was requested first.
- **Lazy loading.** Every page except Login and the error pages is loaded with `React.lazy`. The start file is 355 KB (114 KB gzip), mostly React, the router and Redux. The pages are separate files of 0.3–3.2 KB. For pages of this size, the saving is small. The structure becomes useful when a page needs a heavy library, such as charts.

### 5.3 A problem found by the tests

The edit page crashed at first. `ProjectLayout` passes the project through the outlet context, but the guard between the layout and the page rendered an empty `Outlet`, and the context was lost. Now `RequirePermission` passes the context on.

## 6. Role-Based Access Control

### 6.1 Model

Components check permissions, such as `reports:read`, and not role names. A new role needs only one new line in the permission table. The full specification is in `docs/ROLES.md`.

| Action | Administrator | Manager | Regular User |
|---|---|---|---|
| View projects | All | All | Own |
| Create projects | Yes | Yes | No |
| Edit projects | All | Own | No |
| Delete projects | Yes | No | No |
| Change task status | All | Own projects | Assigned tasks |
| View reports | Yes | Yes | No |
| Manage users and roles | Yes | No | No |

A role is not enough for every decision. A manager may edit projects, but only their own. Such rules need the project itself, so they are checked by functions like `canEditProject(user, project)`.

### 6.2 Levels of protection

1. **Interface.** Menu items and buttons that the user cannot use are hidden. This is for convenience, not security.
2. **Route guards.** `RequireAuth` checks the session and `RequirePermission` checks the permission. If access is denied, the 403 page is shown and the URL does not change.
3. **Server.** Every request is checked again. This is the only real protection, because the user controls the browser and can change any client code or send requests by hand.

The client and the server import the same permission file, so their rules cannot become different.

![A manager opens the administration section](screenshots/manager-forbidden.png)

### 6.3 Session

The server signs the token with HMAC, so a user cannot create a token for another account. The role is not stored in the token. The server reads it for each request, so a role change works immediately. The client menu of that user is updated after a page reload.

The token is kept in `sessionStorage`, so the session survives a reload and ends when the tab is closed. The weak point is that a script injected into the page could read it. A production system should use an `HttpOnly` cookie, token expiry and hashed passwords. The demo has none of these.

## 7. Testing

There are 33 automated tests in three files. They run the real API code, and only the network is replaced.

| Area | What is checked |
|---|---|
| API | Each protected action for all three roles, forged tokens, own projects and tasks, validation |
| Store | Old responses, cancelled requests, cache, network error, 401, sign out |
| Application | Login redirect, ten combinations of role and page, menu, debounce, preserved filters, retry after an error |

The production build was also checked in Chrome with an automated script for each role. The table shows the unauthorized access scenarios. The first one was checked by the application tests, the others in Chrome:

| Scenario | Result |
|---|---|
| Guest opens `/reports` | Login page, then back to `/reports` |
| Regular User opens `/reports` | 403 page, no request to `/api/reports` |
| Regular User sends requests to `/api/reports` and `/api/users` by hand | 403 and 403 |
| Manager opens `/admin` | 403 page, no admin code downloaded |
| Manager opens the edit page of another manager's project | 403 page |
| Token replaced with a forged one | 401, login page |

![A regular user can change only the assigned task](screenshots/user-tasks.png)

## 8. Conclusion

Routing and access control shape the architecture together. The route tree divides the application into modules, a guard at the root of a module protects all its pages, and lazy loading means that a user without access does not download them. Guards make the interface clear, but security depends on the server checks.

For asynchronous data, the most useful decision was to keep the filters in the URL and make the request depend only on it. Cancelling old requests, checking the request id and the debounce removed the search race conditions and most of the unnecessary requests. The main limits are the simple 30-second cache, the lack of protection from simultaneous edits and the simplified login.
