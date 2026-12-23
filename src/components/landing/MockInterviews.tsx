import { Link } from 'react-router-dom'
import { track } from '../../lib/analytics'
import { BrowserFrame, shotSources } from './BrowserFrame'
import { reveal } from './motion'

// Cropped to the lobby cards by scripts/capture_landing.py.
const MOCK_SHOT = shotSources('mock', 1100)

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
 * Mock interview rooms, told as three steps. Every line here is something
 * the lobby and the room actually do (src/pages/InterviewLobbyPage.tsx,
 * src/components/room), and signed in hosts also get their past rooms at
 * /interview/history.
 */
export function MockInterviews() {
  return (
    <section id="mock" aria-labelledby="mock-title" className="l-section">
      <div className="l-wrap grid items-center gap-14 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-20">
        <div ref={reveal} data-reveal className="lg:order-last">
          <p className="l-eyebrow l-kicker">Mock interviews</p>
          <h2 id="mock-title" className="l-h2 mt-3">
            Run a mock interview with a peer
          </h2>
          <p className="l-lede mt-5">
            One of you interviews, the other solves, and both see the same code live.
          </p>

          <ol className="l-steplist mt-9">
            {STEPS.map((step, index) => (
              <li key={step.title}>
                <span className="l-stepnum">{index + 1}</span>
                <span>
                  <span className="l-h3 block">{step.title}</span>
                  <span className="mt-1 block text-[15.5px] leading-[1.6] text-ink-soft">{step.body}</span>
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

        <div ref={reveal} data-reveal className="l-duo [--i:1]">
          <img
            src="/landing/photo-interview.webp"
            srcSet="/landing/photo-interview.webp 1x, /landing/photo-interview@2x.webp 2x"
            width={800}
            height={533}
            alt="A candidate and an interviewer talking across a desk"
            loading="lazy"
            decoding="async"
            className="l-photo"
          />
          {/* The lobby capture, cropped to its two cards, floats over the photo's corner. */}
          <div className="l-duo-over">
            <BrowserFrame title="Interview rooms" ratio="110 / 51">
              <img
                {...MOCK_SHOT}
                sizes="(min-width: 1024px) 400px, 70vw"
                width={1100}
                height={510}
                alt="The interview lobby: join a room with a six character code, or open a new room as the host"
                loading="lazy"
                decoding="async"
              />
            </BrowserFrame>
          </div>
        </div>
      </div>
    </section>
  )
}
