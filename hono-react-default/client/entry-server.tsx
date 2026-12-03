import { StrictMode } from 'react'
import { renderToReadableStream, type RenderToReadableStreamOptions } from 'react-dom/server'
import type { Todo } from '../src/models/todo.ts'
import { SsrPage } from './pages/SsrPage.tsx'

// Data rendered by the server and handed to the client for hydration. Add a page = add a variant.
export type AppState = { page: 'ssr'; todos: Todo[] }

export function Page({ state }: { state: AppState }) {
  switch (state.page) {
    case 'ssr':
      return <SsrPage todos={state.todos} />
  }
}

export function render(state: AppState, options: RenderToReadableStreamOptions) {
  return renderToReadableStream(
    <StrictMode>
      <Page state={state} />
    </StrictMode>,
    options,
  )
}
