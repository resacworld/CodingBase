import { Hono } from 'hono'
import { todoService } from '../services/todoService.ts'

// JSON API, used by the SPA (and anything else).
export const todoEndpoint = new Hono()

todoEndpoint.get('/', async (c) => c.json(await todoService.list()))

todoEndpoint.post('/', async (c) => {
  // Missing/invalid JSON body -> {} so the service answers 400, not 500.
  const body = await c.req.json().catch(() => ({}))
  return c.json(await todoService.add(body?.title), 201)
})
