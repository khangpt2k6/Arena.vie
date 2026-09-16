import { Navigate, Route, Routes } from 'react-router-dom'
import { SignedInGate } from './components/SignedInGate'
import { Navbar } from './components/Navbar'
import { StorageBanner } from './components/StorageBanner'
import { Walkthrough } from './components/Walkthrough'
import { ProblemListPage } from './pages/ProblemListPage'
import { ProblemPage } from './pages/ProblemPage'
import { ProgressPage } from './pages/ProgressPage'
import { InterviewGuidePage } from './pages/InterviewGuidePage'
import { InterviewLobbyPage } from './pages/InterviewLobbyPage'
import { InterviewHistoryPage } from './pages/InterviewHistoryPage'
import { InterviewReviewPage } from './pages/InterviewReviewPage'
import { InterviewRoomPage } from './pages/InterviewRoomPage'
import { RoadmapPage } from './pages/RoadmapPage'

export default function App() {
  return (
    <div className="flex h-full flex-col">
      <Navbar />
      <StorageBanner />
      <Walkthrough />
      <main className="min-h-0 flex-1">
        <Routes>
          <Route path="/" element={<ProblemListPage />} />
          <Route path="/problem/:slug" element={<ProblemPage />} />
          <Route path="/roadmap" element={<RoadmapPage />} />
          <Route path="/progress" element={<ProgressPage />} />
          {/* Reading matter, not a room, so it sits outside the sign in gate. */}
          <Route path="/guide" element={<InterviewGuidePage />} />
          <Route
            path="/interview"
            element={
              <SignedInGate>
                <InterviewLobbyPage />
              </SignedInGate>
            }
          />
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
          <Route
            path="/interview/:roomId"
            element={
              <SignedInGate>
                <InterviewRoomPage />
              </SignedInGate>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}
