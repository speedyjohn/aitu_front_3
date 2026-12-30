import { createAsyncThunk } from '@reduxjs/toolkit'
import { request } from '../api/client'

// createAsyncThunk with the token, the abort signal and one error format { status, message }.
export function createApiThunk(type, run, options) {
  return createAsyncThunk(
    type,
    async (arg, { getState, signal, rejectWithValue }) => {
      const api = (path, init) => request(path, { ...init, signal, token: getState().auth.token })
      try {
        return await run(arg, api)
      } catch (error) {
        if (error.name === 'AbortError') throw error
        return rejectWithValue({ status: error.status ?? 0, message: error.message })
      }
    },
    options
  )
}

export const asyncState = { status: 'idle', error: null, requestId: null }

// Only the latest request may change the state. Older responses are ignored.
export function trackRequest(builder, thunk, onSuccess, onStart) {
  builder
    .addCase(thunk.pending, (state, action) => {
      state.status = 'loading'
      state.error = null
      state.requestId = action.meta.requestId
      onStart?.(state, action)
    })
    .addCase(thunk.fulfilled, (state, action) => {
      if (state.requestId !== action.meta.requestId) return
      state.status = 'succeeded'
      onSuccess(state, action)
    })
    .addCase(thunk.rejected, (state, action) => {
      if (state.requestId !== action.meta.requestId) return
      state.status = action.meta.aborted ? 'idle' : 'failed'
      state.error = action.meta.aborted ? null : (action.payload ?? { status: 0, message: action.error.message })
    })
}
