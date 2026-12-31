import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import { Root } from './Root'

/** The landing page as HTML, for scripts/prerender.ts. */
export function landingHtml(): string {
  return renderToString(
    <StrictMode>
      <StaticRouter location="/">
        <Root />
      </StaticRouter>
    </StrictMode>,
  )
}
