import { Suspense, lazy, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppLinks } from './components/AppLinks'
import { ErrorBoundary } from './components/ErrorBoundary'
import { SignedInGate } from './components/SignedInGate'
import { SignInDialog } from './components/SignInDialog'
import { Navbar } from './components/Navbar'
import { StorageBanner } from './components/StorageBanner'
import { UpdateNote } from './components/UpdateNote'
import { Walkthrough } from './components/Walkthrough'
import { Loading } from './components/Loading'
import { VipGate } from './components/vip/Vip'
import { LoopBar } from './components/loops/LoopBar'
import { desktop } from './lib/desktop'
import { titleFor } from './lib/pageMeta'

const ProblemListPage = lazy(() => import('./pages/ProblemListPage').then((module) => ({ default: module.ProblemListPage })))
const ProblemRoute = lazy(() => import('./pages/ProblemRoute').then((module) => ({ default: module.ProblemRoute })))
const ProgressPage = lazy(() => import('./pages/ProgressPage').then((module) => ({ default: module.ProgressPage })))
const LeaderboardPage = lazy(() => import('./pages/LeaderboardPage').then((module) => ({ default: module.LeaderboardPage })))
const InterviewGuidePage = lazy(() => import('./pages/InterviewGuidePage').then((module) => ({ default: module.InterviewGuidePage })))
const InterviewLobbyPage = lazy(() => import('./pages/InterviewLobbyPage').then((module) => ({ default: module.InterviewLobbyPage })))
const InterviewJoinPage = lazy(() => import('./pages/InterviewJoinPage').then((module) => ({ default: module.InterviewJoinPage })))
const InterviewHistoryPage = lazy(() => import('./pages/InterviewHistoryPage').then((module) => ({ default: module.InterviewHistoryPage })))
const InterviewReviewPage = lazy(() => import('./pages/InterviewReviewPage').then((module) => ({ default: module.InterviewReviewPage })))
const InterviewRoomPage = lazy(() => import('./pages/InterviewRoomPage').then((module) => ({ default: module.InterviewRoomPage })))
const RoadmapPage = lazy(() => import('./pages/RoadmapPage').then((module) => ({ default: module.RoadmapPage })))
const LegalPage = lazy(() => import('./pages/LegalPage').then((module) => ({ default: module.LegalPage })))
const CoachWidget = lazy(() => import('./components/coach/CoachWidget').then((module) => ({ default: module.CoachWidget })))
const CompaniesPage = lazy(() => import('./pages/CompaniesPage'))
const VipPage = lazy(() => import('./pages/VipPage'))
const AdminPage = lazy(() => import('./pages/AdminPage'))
const ReplayPage = lazy(() => import('./pages/ReplayPage'))
const QueuePage = lazy(() => import('./pages/QueuePage'))
const LoopsPage = lazy(() => import('./pages/LoopsPage'))
const LoopPage = lazy(() => import('./pages/LoopPage'))
const AgentsPage = lazy(() => import('./pages/AgentsPage'))
const SignedInPage = lazy(() => import('./pages/SignedInPage').then((module) => ({ default: module.SignedInPage })))

const pageFallback = <Loading />

/**
 * Everything but the landing page: the navbar, banners and every route.
 *
 * Its own module so App can load it lazily. The pages pull in the whole problem
 * registry, which is most of the bundle, and a visitor on the landing page
 * should see the hero before any of that arrives.
 */
export default function AppShell() {
  const { pathname } = useLocation()

  useEffect(() => {
    document.title = titleFor(pathname)
  }, [pathname])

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
      {desktop && <AppLinks />}
      {desktop && <UpdateNote />}
      <StorageBanner />
      <Walkthrough />
      <SignInDialog />
      <LoopBar />
      <main id="main" tabIndex={-1} className="min-h-0 flex-1 outline-none">
        <ErrorBoundary resetKey={pathname}>
          <Suspense fallback={pageFallback}>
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
            <Route
              path="/agents"
              element={
                <Suspense fallback={pageFallback}>
                  <AgentsPage />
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
            <Route path="/signed-in" element={<SignedInPage />} />
            <Route path="/privacy" element={<LegalPage doc="privacy" />} />
            <Route path="/terms" element={<LegalPage doc="terms" />} />
            <Route path="*" element={<Navigate to="/problems" replace />} />
          </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>
      <Suspense fallback={null}>
        <CoachWidget />
      </Suspense>
    </div>
  )
}
