import { Suspense, lazy } from 'react'
import { useLocation } from 'react-router-dom'
import { ErrorBoundary } from './components/ErrorBoundary'
import { LandingPage } from './pages/LandingPage'
import { Owl } from './components/Owl'

// The app proper loads on demand. The landing page is the one route that ships
// in the entry chunk, so a first visit paints without the problem registry.
const AppShell = lazy(() => import('./AppShell'))

export default function App() {
  const { pathname } = useLocation()

  // The landing page brings its own header and footer, so it skips the app's
  // navbar, storage banner and first visit walkthrough entirely.
  if (pathname === '/') {
    return (
      <ErrorBoundary resetKey={pathname}>
        <LandingPage />
      </ErrorBoundary>
    )
  }

  return (
    <Suspense
      fallback={
        <div className="grid h-full place-items-center">
          <Owl mood="coffee" size={96} motion="bob" eager alt="Loading" />
        </div>
      }
    >
      <AppShell />
    </Suspense>
  )
}
