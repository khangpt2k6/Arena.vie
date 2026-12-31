import App from './App'
import { useRouteAnalytics } from './lib/useRouteAnalytics'

function RouteAnalytics() {
  useRouteAnalytics()
  return null
}

/** Everything under the router. main.tsx and entry-prerender.tsx render this same tree, so the landing page can hydrate. */
export function Root() {
  return (
    <>
      <RouteAnalytics />
      <App />
    </>
  )
}
