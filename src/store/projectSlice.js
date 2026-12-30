import { createSlice } from '@reduxjs/toolkit'
import { asyncState, createApiThunk, trackRequest } from './async'

export const fetchProject = createApiThunk('project/fetch', (id, api) => api(`/projects/${encodeURIComponent(id)}`))

export const saveProject = createApiThunk('project/save', ({ id, ...body }, api) =>
  id ? api(`/projects/${id}`, { method: 'PUT', body }) : api('/projects', { method: 'POST', body })
)

export const deleteProject = createApiThunk('project/delete', (id, api) => api(`/projects/${id}`, { method: 'DELETE' }))

export const updateTask = createApiThunk('project/updateTask', ({ id, status }, api) =>
  api(`/tasks/${id}`, { method: 'PATCH', body: { status } })
)

const projectSlice = createSlice({
  name: 'project',
  initialState: { ...asyncState, item: null },
  reducers: {},
  extraReducers: (builder) => {
    trackRequest(
      builder,
      fetchProject,
      (state, { payload }) => {
        state.item = payload
      },
      (state, { meta }) => {
        // Do not show the previous project while a different one is loading.
        if (String(state.item?.id) !== String(meta.arg)) state.item = null
      }
    )
    builder
      .addCase(saveProject.fulfilled, (state, { payload }) => {
        if (state.item?.id === payload.id) state.item = payload
      })
      .addCase(updateTask.fulfilled, (state, { payload }) => {
        const index = state.item?.tasks.findIndex((t) => t.id === payload.id) ?? -1
        if (index >= 0) state.item.tasks[index] = payload
      })
  },
})

export default projectSlice.reducer
