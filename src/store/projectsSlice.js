import { createSlice, isAnyOf } from '@reduxjs/toolkit'
import { asyncState, createApiThunk, trackRequest } from './async'
import { deleteProject, saveProject } from './projectSlice'

export const CACHE_TIME = 30_000

// The argument is the query string, for example "q=portal&status=Active".
export const fetchProjects = createApiThunk('projects/fetch', (query, api) => api(`/projects?${query}`), {
  condition: (query, { getState }) => {
    const { status, query: loaded, loadedAt } = getState().projects
    return !(status === 'succeeded' && loaded === query && Date.now() - loadedAt < CACHE_TIME)
  },
})

const projectsSlice = createSlice({
  name: 'projects',
  initialState: { ...asyncState, items: [], total: 0, page: 1, pages: 1, query: null, loadedAt: 0 },
  reducers: {},
  extraReducers: (builder) => {
    trackRequest(builder, fetchProjects, (state, { payload, meta }) => {
      Object.assign(state, payload, { query: meta.arg, loadedAt: Date.now() })
    })
    builder.addMatcher(isAnyOf(saveProject.fulfilled, deleteProject.fulfilled), (state) => {
      state.loadedAt = 0
    })
  },
})

export default projectsSlice.reducer
