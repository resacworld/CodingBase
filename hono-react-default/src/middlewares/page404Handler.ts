import type { NotFoundHandler } from 'hono'

export const page404Handler: NotFoundHandler = (c) => c.json({ error: 'Page Not Found' }, 404)
