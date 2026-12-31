import { Link } from 'react-router-dom'
import { track } from '../../lib/analytics'
import { RoomScene } from './RoomScene'
import { reveal } from './motion'

const STEPS = [
  {
    title: 'Host a room',
    body: 'Free sign in. Pick a problem or a shared whiteboard.',
  },
  {
    title: 'Send the invite',
    body: 'A six character code or a link. Guests need no account.',
  },
  {
    title: 'Interview together',
    body: 'Shared editor, clock, audio and video, and private interviewer notes.',
  },
]

/**
 * Mock interview rooms: one interview seen from both seats, and the three
 * steps to get there. Every line here is something the lobby and the room
 * actually do (src/pages/InterviewLobbyPage.tsx, src/components/room), and
 * signed in hosts also get their past rooms at /interview/history.
 */
export function MockInterviews() {
  return (
    <section id="mock" aria-labelledby="mock-title" className="l-section">
      <div className="l-wrap">
        <div ref={reveal} data-reveal className="l-head-split">
          <div>
            <h2 id="mock-title" className="l-h2">
              Run a mock interview with a peer
            </h2>
          </div>
          <p className="l-lede">One of you interviews, the other solves, and both see the same code live.</p>
        </div>

        <div ref={reveal} data-reveal>
          <RoomScene />
        </div>

        <ol className="l-room-steps">
          {STEPS.map((step, index) => (
            <li key={step.title}>
              <span aria-hidden="true" className="l-stepnum">
                0{index + 1}
              </span>
              <span>
                <span className="l-step-title">{step.title}</span>
                <span className="l-step-body">{step.body}</span>
              </span>
            </li>
          ))}
        </ol>

        <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link to="/interview" className="l-outline" onClick={() => track('landing_cta', { cta: 'mock' })}>
            Open the lobby
          </Link>
          <Link to="/guide" className="l-link">
            Scoring guide
          </Link>
        </div>
      </div>
    </section>
  )
}
