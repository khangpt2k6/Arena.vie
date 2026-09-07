import { Navigate, Route, Routes } from 'react-router-dom'
import { Navbar } from './components/Navbar'
import { StorageBanner } from './components/StorageBanner'
import { ProblemListPage } from './pages/ProblemListPage'
import { ProblemPage } from './pages/ProblemPage'
import { ProgressPage } from './pages/ProgressPage'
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
      <main className="min-h-0 flex-1">
        <Routes>
          <Route path="/" element={<ProblemListPage />} />
          <Route path="/problem/:slug" element={<ProblemPage />} />
          <Route path="/roadmap" element={<RoadmapPage />} />
          <Route path="/progress" element={<ProgressPage />} />
          <Route path="/interview" element={<InterviewLobbyPage />} />
          <Route path="/interview/history" element={<InterviewHistoryPage />} />
          <Route path="/interview/history/:roomId" element={<InterviewReviewPage />} />
          <Route path="/interview/:roomId" element={<InterviewRoomPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}
