import { Link } from 'react-router-dom'
import { track } from '../../lib/analytics'
import { BrowserFrame, shotSources } from './BrowserFrame'
import { Spark } from './icons'
import { Morph } from './Morph'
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
 *
 * Layered rather than side by side: the photograph runs the full width of
 * the page, the steps come up over its lower left in an ink card, and the
 * lobby capture overlaps its lower right edge. A sun ring sits on the
 * photograph's top corner and a coral "Live" sticker on the other.
 */
export function MockInterviews() {
  return (
    <section id="mock" aria-labelledby="mock-title" className="l-section">
      <div className="l-wrap">
        <div ref={reveal} data-reveal className="l-head-split">
          <div>
            <p className="l-eyebrow l-kicker">
              <Spark className="l-eyebrow-spark" />
              Mock interviews
            </p>
            <h2 id="mock-title" className="l-h2">
              Run a mock interview with a peer
            </h2>
          </div>
          <p className="l-lede">One of you interviews, the other solves, and both see the same code live.</p>
        </div>

        <div className="l-mock">
          <div ref={reveal} data-reveal className="l-mock-photo">
            <img
              src="/landing/photo-interview.webp"
              srcSet="/landing/photo-interview.webp 800w, /landing/photo-interview@2x.webp 1152w"
              sizes="(min-width: 1240px) 1200px, 100vw"
              width={800}
              height={533}
              alt="A candidate and an interviewer talking across a desk"
              loading="lazy"
              decoding="async"
              className="l-photo"
            />
            <div aria-hidden="true" className="l-mock-ring">
              <Morph shapes={['squircle', 'star4', 'pill', 'clover']} hole={0.44} period={3.3} spin={-9} delay={1.1} />
            </div>
            <span aria-hidden="true" className="l-sticker l-sticker-hot l-mock-sticker">
              Live
            </span>
          </div>

          <div className="l-mock-over">
            <div ref={reveal} data-reveal className="l-card l-ink-card l-mock-steps [--i:1]">
              <ol className="l-steplist">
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

              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
                <Link to="/interview" className="l-outline" onClick={() => track('landing_cta', { cta: 'mock' })}>
                  Open the lobby
                </Link>
                <Link to="/guide" className="l-link">
                  Scoring guide
                </Link>
              </div>
            </div>

            {/* The lobby capture, cropped to its two cards, over the photo's lower edge. */}
            <div ref={reveal} data-reveal className="l-mock-lobby [--i:2]">
              <BrowserFrame title="Interview rooms" ratio="110 / 51">
                <img
                  {...MOCK_SHOT}
                  sizes="(min-width: 1024px) 560px, 90vw"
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
      </div>
    </section>
  )
}
