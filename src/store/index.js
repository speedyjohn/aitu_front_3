import { combineReducers, configureStore } from '@reduxjs/toolkit'
import auth, { sessionFromToken } from './authSlice'
import project from './projectSlice'
import projects from './projectsSlice'
import reports from './reportsSlice'
import users from './usersSlice'

const appReducer = combineReducers({ auth, project, projects, reports, users })

// When the session ends, all loaded data is removed so the next user cannot see it.
function rootReducer(state, action) {
  const next = appReducer(state, action)
  return state?.auth.token && !next.auth.token ? appReducer({ auth: next.auth }, { type: 'reset' }) : next
}

export function createStore(token = null) {
  return configureStore({
    reducer: rootReducer,
    preloadedState: { auth: sessionFromToken(token) },
  })
}
