import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { ErrorBoundary } from './components/ErrorBoundary'
import { SignedInGate } from './components/SignedInGate'
import { SignInDialog } from './components/SignInDialog'
import { Navbar } from './components/Navbar'
import { StorageBanner } from './components/StorageBanner'
import { Walkthrough } from './components/Walkthrough'
import { ProblemListPage } from './pages/ProblemListPage'
import { ProblemRoute } from './pages/ProblemRoute'
import { ProgressPage } from './pages/ProgressPage'
import { LeaderboardPage } from './pages/LeaderboardPage'
import { InterviewGuidePage } from './pages/InterviewGuidePage'
import { InterviewLobbyPage } from './pages/InterviewLobbyPage'
import { InterviewJoinPage } from './pages/InterviewJoinPage'
import { InterviewHistoryPage } from './pages/InterviewHistoryPage'
import { InterviewReviewPage } from './pages/InterviewReviewPage'
import { InterviewRoomPage } from './pages/InterviewRoomPage'
import { RoadmapPage } from './pages/RoadmapPage'
import { LegalPage } from './pages/LegalPage'
import { Owl } from './components/Owl'
import { VipGate } from './components/vip/Vip'
import { CoachWidget } from './components/coach/CoachWidget'
import { LoopBar } from './components/loops/LoopBar'

const CompaniesPage = lazy(() => import('./pages/CompaniesPage'))
const VipPage = lazy(() => import('./pages/VipPage'))
const AdminPage = lazy(() => import('./pages/AdminPage'))
const ReplayPage = lazy(() => import('./pages/ReplayPage'))
const QueuePage = lazy(() => import('./pages/QueuePage'))
const LoopsPage = lazy(() => import('./pages/LoopsPage'))
const LoopPage = lazy(() => import('./pages/LoopPage'))

const pageFallback = (
  <div className="grid h-[60vh] place-items-center">
    <Owl mood="coffee" size={96} motion="bob" eager alt="Loading" />
  </div>
)

/**
 * Everything but the landing page: the navbar, banners and every route.
 *
 * Its own module so App can load it lazily. The pages pull in the whole problem
 * registry, which is most of the bundle, and a visitor on the landing page
 * should see the hero before any of that arrives.
 */
export default function AppShell() {
  const { pathname } = useLocation()

  return (
    <div className="flex h-full flex-col">
      <a
        href="#main"
        onClick={(event) => {
          // Moves the focus without leaving #main in the address bar.
          event.preventDefault()
          document.getElementById('main')?.focus()
        }}
        className="fixed top-3 left-4 z-50 -translate-y-20 rounded-lg bg-brand px-4 py-2 text-[13.5px] font-semibold text-on-brand focus:translate-y-0"
      >
        Skip to content
      </a>
      <Navbar />
      <StorageBanner />
      <Walkthrough />
      <SignInDialog />
      <LoopBar />
      <main id="main" tabIndex={-1} className="min-h-0 flex-1 outline-none">
        <ErrorBoundary resetKey={pathname}>
          <Routes>
            <Route path="/problems" element={<ProblemListPage />} />
            <Route path="/problem/:slug" element={<ProblemRoute />} />
            {/* Open to a guest: the round it reviews is in their own browser. */}
            <Route
              path="/replay/:id"
              element={
                <Suspense fallback={pageFallback}>
                  <ReplayPage />
                </Suspense>
              }
            />
            {/* Open to a guest: it needs no account and keeps its score in the browser. */}
            <Route
              path="/queue"
              element={
                <Suspense fallback={pageFallback}>
                  <QueuePage />
                </Suspense>
              }
            />
            {/* Open to a guest too: how each company interviews, and a run of it. */}
            <Route
              path="/loops"
              element={
                <Suspense fallback={pageFallback}>
                  <LoopsPage />
                </Suspense>
              }
            />
            <Route
              path="/loop/:company"
              element={
                <Suspense fallback={pageFallback}>
                  <LoopPage />
                </Suspense>
              }
            />
            <Route path="/roadmap" element={<RoadmapPage />} />
            <Route path="/progress" element={<ProgressPage />} />
            <Route path="/leaderboard" element={<LeaderboardPage />} />
            <Route
              path="/companies"
              element={
                <VipGate title="Companies is part of VIP">
                  <Suspense fallback={pageFallback}>
                    <CompaniesPage />
                  </Suspense>
                </VipGate>
              }
            />
            <Route
              path="/vip"
              element={
                <Suspense fallback={pageFallback}>
                  <VipPage />
                </Suspense>
              }
            />
            <Route
              path="/admin"
              element={
                <SignedInGate>
                  <Suspense fallback={pageFallback}>
                    <AdminPage />
                  </Suspense>
                </SignedInGate>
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
            <Route path="/privacy" element={<LegalPage doc="privacy" />} />
            <Route path="/terms" element={<LegalPage doc="terms" />} />
            <Route path="*" element={<Navigate to="/problems" replace />} />
          </Routes>
        </ErrorBoundary>
      </main>
      <CoachWidget />
    </div>
  )
}
