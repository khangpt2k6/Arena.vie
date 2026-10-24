import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { initTheme } from './lib/theme'
import { initAnalytics } from './lib/analytics'
import { useRouteAnalytics } from './lib/useRouteAnalytics'
import './index.css'

// Before React, so the store and the `hl-` custom properties agree with the
// `data-theme` the inline script in index.html already stamped. That script
// handles the first paint; this handles everything that reads the value.
initTheme()
// A no-op unless VITE_POSTHOG_KEY is set. See src/lib/analytics.ts.
initAnalytics()

function RouteAnalytics() {
  useRouteAnalytics()
  return null
}

// A deploy renames every chunk. A tab opened before it asks for names that no
// longer exist, and the lazy import rejects, which used to unmount the whole
// app. Reload once to pick up the new build; a second failure inside the
// window falls through to the error boundary instead of looping.
const RELOAD_KEY = 'oop-arena.chunk-reload'
window.addEventListener('vite:preloadError', (event) => {
  let last = 0
  try {
    last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0)
  } catch {
    // Storage blocked. Reload anyway; the browser cache is fresh by then.
  }
  if (Date.now() - last < 15000) return
  event.preventDefault()
  try {
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()))
  } catch {
    // Same as above.
  }
  window.location.reload()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <RouteAnalytics />
      <App />
    </BrowserRouter>
  </StrictMode>,
)
