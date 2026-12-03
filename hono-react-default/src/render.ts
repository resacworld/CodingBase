import fs from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Context, Hono } from 'hono'
import { getRequestListener } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import type { ViteDevServer } from 'vite'
import type { AppState } from '../client/entry-server.tsx'

type Render = typeof import('../client/entry-server.tsx').render

const ABORT_DELAY = 10_000

let vite: ViteDevServer | undefined
let prodTemplate = ''
let prodRender: Render | undefined

// Returns the Node request listener. Dev: Vite middleware (HMR, on-the-fly TSX) in front of Hono.
// Prod: static files from `npm run build`.
export async function setupFrontend(app: Hono) {
  const listener = getRequestListener(app.fetch)
  if (process.env.NODE_ENV === 'production') {
    prodTemplate = await fs.readFile('dist/client/index.html', 'utf-8')
    const entry = '../dist/server/entry-server.js'
    prodRender = (await import(entry)).render
    app.use(serveStatic({ root: 'dist/client', index: '' }))
    return listener
  }
  const { createServer } = await import('vite')
  vite = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
  return (req: IncomingMessage, res: ServerResponse) => vite!.middlewares(req, res, () => listener(req, res))
}

// No state = SPA shell (empty #root). With state = React rendered server-side and streamed.
export async function renderPage(c: Context, state?: AppState) {
  try {
    let template = prodTemplate
    let render = prodRender!
    if (vite) {
      template = await vite.transformIndexHtml(c.req.path, await fs.readFile('index.html', 'utf-8'))
      render = (await vite.ssrLoadModule('/client/entry-server.tsx')).render
    }

    if (!state) return c.html(template.replace('<!--app-state-->', '').replace('<!--app-html-->', ''))

    // Escape "<" so user data can't close the <script> tag (XSS).
    const stateScript = `<script>window.__STATE__=${JSON.stringify(state).replace(/</g, '\\u003c')}</script>`
    const [head, tail] = template.replace('<!--app-state-->', stateScript).split('<!--app-html-->')

    // Resolves once the shell is ready (rejects on shell error): send the head, stream React's HTML, then the tail.
    const stream = await render(state, { signal: AbortSignal.timeout(ABORT_DELAY), onError: console.error })
    const enc = new TextEncoder()
    const body = stream.pipeThrough(
      new TransformStream({
        start: (ctl) => ctl.enqueue(enc.encode(head)),
        flush: (ctl) => ctl.enqueue(enc.encode(tail)),
      }),
    )
    return c.body(body, 200, { 'Content-Type': 'text/html; charset=UTF-8' })
  } catch (e) {
    vite?.ssrFixStacktrace(e as Error)
    throw e
  }
}
