import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { ErrorBoundary } from './components/ErrorBoundary'
import { SignedInGate } from './components/SignedInGate'
import { Navbar } from './components/Navbar'
import { StorageBanner } from './components/StorageBanner'
import { Walkthrough } from './components/Walkthrough'
import { ProblemListPage } from './pages/ProblemListPage'
import { ProblemRoute } from './pages/ProblemRoute'
import { ProgressPage } from './pages/ProgressPage'
import { InterviewGuidePage } from './pages/InterviewGuidePage'
import { InterviewLobbyPage } from './pages/InterviewLobbyPage'
import { InterviewJoinPage } from './pages/InterviewJoinPage'
import { InterviewHistoryPage } from './pages/InterviewHistoryPage'
import { InterviewReviewPage } from './pages/InterviewReviewPage'
import { InterviewRoomPage } from './pages/InterviewRoomPage'
import { RoadmapPage } from './pages/RoadmapPage'
import { Owl } from './components/Owl'
import { LandingPage } from './pages/LandingPage'

const CompaniesPage = lazy(() => import('./pages/CompaniesPage'))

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
    <div className="flex h-full flex-col">
      <Navbar />
      <StorageBanner />
      <Walkthrough />
      <main className="min-h-0 flex-1">
        <ErrorBoundary resetKey={pathname}>
          <Routes>
            <Route path="/problems" element={<ProblemListPage />} />
            <Route path="/problem/:slug" element={<ProblemRoute />} />
            <Route path="/roadmap" element={<RoadmapPage />} />
            <Route path="/progress" element={<ProgressPage />} />
            <Route
              path="/companies"
              element={
                <Suspense
                  fallback={
                    <div className="grid h-[60vh] place-items-center">
                      <Owl mood="coffee" size={96} motion="bob" eager alt="Loading" />
                    </div>
                  }
                >
                  <CompaniesPage />
                </Suspense>
              }
            />
            {/* Reading matter, not a room, so it sits outside the sign in gate. */}
            <Route path="/guide" element={<InterviewGuidePage />} />
            {/* Open to a guest: the room code is the only key a candidate needs. */}
            <Route path="/interview" element={<InterviewLobbyPage />} />
            {/* Where an invite link lands. Also open to a guest, and listed ahead
                of the room route so a reader of this file sees it is not a room id. */}
            <Route path="/interview/join/:code" element={<InterviewJoinPage />} />
            <Route
              path="/interview/history"
              element={
                <SignedInGate>
                  <InterviewHistoryPage />
                </SignedInGate>
              }
            />
            <Route
              path="/interview/history/:roomId"
              element={
                <SignedInGate>
                  <InterviewReviewPage />
                </SignedInGate>
              }
            />
            <Route path="/interview/:roomId" element={<InterviewRoomPage />} />
            <Route path="*" element={<Navigate to="/problems" replace />} />
          </Routes>
        </ErrorBoundary>
      </main>
    </div>
  )
}
