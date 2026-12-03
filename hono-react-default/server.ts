import { createServer } from 'node:http'
import { Hono } from 'hono'
import { errorHandler } from './src/middlewares/errorHandler.ts'
import { page404Handler } from './src/middlewares/page404Handler.ts'
import { todoEndpoint } from './src/endpoint/todoEndpoint.ts'
import { pageEndpoint } from './src/endpoint/pageEndpoint.ts'
import { setupFrontend } from './src/render.ts'

const port = Number(process.env.PORT)

const app = new Hono()
app.route('/api/todos', todoEndpoint)
app.route('/', pageEndpoint)

app.onError(errorHandler)
app.notFound(page404Handler)

// After the routes: in prod, static files only serve paths no route matched.
createServer(await setupFrontend(app)).listen(port, () => console.log(`http://localhost:${port}`))
