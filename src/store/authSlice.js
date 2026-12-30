import { createSlice } from '@reduxjs/toolkit'
import { createApiThunk } from './async'

export const login = createApiThunk('auth/login', (body, api) => api('/login', { method: 'POST', body }))
export const restoreSession = createApiThunk('auth/restore', (_, api) => api('/me'))

const anonymous = { token: null, user: null, status: 'anonymous', error: null, loggedOut: false }

export const sessionFromToken = (token) => (token ? { ...anonymous, token, status: 'checking' } : anonymous)

const authSlice = createSlice({
  name: 'auth',
  initialState: anonymous,
  reducers: {
    logout: () => ({ ...anonymous, loggedOut: true }),
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.fulfilled, (state, { payload }) => ({
        ...anonymous,
        token: payload.token,
        user: payload.user,
        status: 'authenticated',
      }))
      .addCase(restoreSession.pending, (state) => {
        state.status = 'checking'
        state.error = null
      })
      .addCase(restoreSession.fulfilled, (state, { payload }) => {
        state.user = payload
        state.status = 'authenticated'
      })
      .addCase(restoreSession.rejected, (state, { payload }) => {
        state.status = 'error'
        state.error = payload
      })
      // Any 401 means that the session is not valid any more.
      .addMatcher(
        (action) => action.payload?.status === 401 && action.type.endsWith('/rejected'),
        () => anonymous
      )
  },
})

export const { logout } = authSlice.actions
export default authSlice.reducer
