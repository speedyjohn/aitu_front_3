import { createApi } from './api.js'

// Latency is random on purpose: responses can arrive in the wrong order, as in a real network.
const LATENCY = { normal: [200, 900], slow: [2000, 3000], fail: [300, 600] }

export function apiMiddleware() {
  // The key is fixed for local development so that sessions survive a server restart.
  const handle = createApi({ secret: process.env.API_SECRET ?? 'local-demo-secret' })

  return async (req, res) => {
    const mode = LATENCY[req.headers['x-demo-mode']] ? req.headers['x-demo-mode'] : 'normal'
    const [min, max] = LATENCY[mode]
    let result
    try {
      let text = ''
      for await (const chunk of req) text += chunk
      await new Promise((resolve) => setTimeout(resolve, min + Math.random() * (max - min)))
      result =
        mode === 'fail'
          ? { status: 500, body: { message: 'Server is not available' } }
          : handle({
              method: req.method,
              url: req.url,
              token: req.headers.authorization?.replace('Bearer ', ''),
              body: text ? JSON.parse(text) : undefined,
            })
    } catch (error) {
      result =
        error instanceof SyntaxError
          ? { status: 400, body: { message: 'Invalid JSON' } }
          : { status: 500, body: { message: 'Internal server error' } }
    }
    res.statusCode = result.status
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Cache-Control', 'no-store')
    res.end(JSON.stringify(result.body))
  }
}
