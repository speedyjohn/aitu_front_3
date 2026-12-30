import { createSlice } from '@reduxjs/toolkit'
import { asyncState, createApiThunk, trackRequest } from './async'

export const fetchUsers = createApiThunk('users/fetch', (_, api) => api('/users'))
export const changeRole = createApiThunk('users/changeRole', ({ id, role }, api) =>
  api(`/users/${id}`, { method: 'PATCH', body: { role } })
)

const usersSlice = createSlice({
  name: 'users',
  initialState: { ...asyncState, items: [] },
  reducers: {},
  extraReducers: (builder) => {
    trackRequest(builder, fetchUsers, (state, { payload }) => {
      state.items = payload
    })
    builder.addCase(changeRole.fulfilled, (state, { payload }) => {
      const user = state.items.find((u) => u.id === payload.id)
      if (user) user.role = payload.role
    })
  },
})

export default usersSlice.reducer
