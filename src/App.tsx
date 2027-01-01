import { Suspense, lazy } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { ErrorBoundary } from './components/ErrorBoundary'
import { LandingPage } from './pages/LandingPage'
import { Loading } from './components/Loading'
import { desktop } from './lib/desktop'

// The app proper loads on demand. The landing page is the one route that ships
// in the entry chunk, so a first visit paints without the problem registry.
const AppShell = lazy(() => import('./AppShell'))

export default function App() {
  const { pathname } = useLocation()

  // Somebody who installed the app does not have to be told about it.
  if (pathname === '/' && desktop) return <Navigate to="/problems" replace />

  // The landing page brings its own header and footer, so it skips the app's
  // navbar and storage banner entirely.
  if (pathname === '/') {
    return (
      <ErrorBoundary resetKey={pathname}>
        <LandingPage />
      </ErrorBoundary>
    )
  }

  return (
    <Suspense
      fallback={<Loading className="grid h-full place-items-center" />}
    >
      <AppShell />
    </Suspense>
  )
}
