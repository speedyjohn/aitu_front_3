import { createSlice } from '@reduxjs/toolkit'
import { asyncState, createApiThunk, trackRequest } from './async'

export const fetchReports = createApiThunk('reports/fetch', (_, api) => api('/reports'))

const reportsSlice = createSlice({
  name: 'reports',
  initialState: { ...asyncState, data: null },
  reducers: {},
  extraReducers: (builder) => {
    trackRequest(builder, fetchReports, (state, { payload }) => {
      state.data = payload
    })
  },
})

export default reportsSlice.reducer
