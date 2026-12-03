import { Hono } from 'hono'
import { renderPage } from '../render.ts'
import { todoService } from '../services/todoService.ts'

// HTML pages. SSR = data fetched + rendered on the server. SPA = empty shell, the browser does everything.
export const pageEndpoint = new Hono()

pageEndpoint.get('/', (c) => c.html('<a href="/ssr">SSR</a> | <a href="/spa">SPA</a>'))

// SSR calls the service directly, no HTTP round-trip.
pageEndpoint.get('/ssr', async (c) => renderPage(c, { page: 'ssr', todos: await todoService.list() }))

// Catch-all (/spa and /spa/whatever) so client-side sub-routes survive a refresh.
pageEndpoint.get('/spa/*', (c) => renderPage(c))
