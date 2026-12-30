export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

let mode = 'normal'
export const getApiMode = () => mode
export const setApiMode = (value) => {
  mode = value
}

export async function request(path, { method = 'GET', body, token, signal } = {}) {
  let response
  let data
  try {
    response = await fetch(`/api${path}`, {
      method,
      signal,
      headers: {
        'x-demo-mode': mode,
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(body && { 'Content-Type': 'application/json' }),
      },
      body: body && JSON.stringify(body),
    })
    data = await response.json()
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError(0, 'Cannot connect to the server')
  }
  if (!response.ok) throw new ApiError(response.status, data.message)
  return data
}
