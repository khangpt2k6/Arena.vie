import { Navigate, Route, Routes } from 'react-router-dom'
import { AllowlistGate } from './components/AllowlistGate'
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
          {/* Reading matter, not a room, so it sits outside the allowlist gate. */}
          <Route path="/guide" element={<InterviewGuidePage />} />
          <Route
            path="/interview"
            element={
              <AllowlistGate>
                <InterviewLobbyPage />
              </AllowlistGate>
            }
          />
          <Route
            path="/interview/history"
            element={
              <AllowlistGate>
                <InterviewHistoryPage />
              </AllowlistGate>
            }
          />
          <Route
            path="/interview/history/:roomId"
            element={
              <AllowlistGate>
                <InterviewReviewPage />
              </AllowlistGate>
            }
          />
          <Route
            path="/interview/:roomId"
            element={
              <AllowlistGate>
                <InterviewRoomPage />
              </AllowlistGate>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}
