import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { track } from '../../lib/analytics'
import { Owl } from '../Owl'
import { BrowserFrame, shotSources } from './BrowserFrame'
import { ArrowRight } from './icons'
import { reveal } from './motion'
import { SplitWords } from './SplitWords'

// Cropped to the lobby cards by scripts/capture_landing.py.
const MOCK_SHOT = shotSources('mock', 1100)

const STEPS = [
  {
    title: 'Host a room',
    body: 'Pick a problem from the list, or open a design round on a shared whiteboard. Hosting takes a free sign in.',
  },
  {
    title: 'Send the invite',
    body: 'Share the six character code or the invite link. Your candidate joins as a guest, no account needed.',
  },
  {
    title: 'Run the round together',
    body: 'One shared editor, a running clock, audio and video in the room, and private notes only the interviewer sees.',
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
    <section id="mock" aria-labelledby="mock-title" className="scroll-mt-20 bg-surface py-20 sm:py-28">
      <div className="mx-auto grid max-w-[1200px] items-center gap-14 px-4 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
        <div ref={reveal} data-reveal>
          <p className="l-eyebrow text-amber-text">Mock interviews</p>
          <h2 id="mock-title" className="l-display mt-3 text-[38px] text-ink sm:text-[52px]">
            <SplitWords text="Bring a friend into the ring." />
          </h2>
          <p className="mt-5 text-[17px] leading-[1.65] text-ink-soft">
            Practicing alone only gets you so far. Trade rounds with a friend: one of you interviews, the other
            solves, and you both see the same code as it is typed.
          </p>

          <ol className="mt-8 grid gap-5">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-night font-mono text-[12px] font-bold text-amber">
                  {index + 1}
                </span>
                <span>
                  <span className="block text-[16px] font-bold text-ink">{step.title}</span>
                  <span className="mt-1 block text-[15px] leading-[1.6] text-ink-soft">{step.body}</span>
                </span>
              </li>
            ))}
          </ol>

          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link to="/interview" className="l-outline" onClick={() => track('landing_cta', { cta: 'mock' })}>
              Open the interview lobby
              <ArrowRight />
            </Link>
            <Link to="/guide" className="l-link">
              Read the scoring guide
            </Link>
          </div>
        </div>

        <div ref={reveal} data-reveal className="relative pt-20 [--i:2]">
          <div className="l-perch left-2 top-20 -translate-y-[66%] sm:left-6">
            <Owl mood="music" size={124} motion="idle" alt="The owl coding with headphones on" />
          </div>
          {/* Cropped to the two lobby cards, so the frame is all content. */}
          <BrowserFrame title="Interview rooms" ratio="110 / 51">
            <img
              {...MOCK_SHOT}
              sizes="(min-width: 1024px) 620px, 100vw"
              width={1100}
              height={510}
              alt="The interview lobby: join a room with a six character code, or open a new room as the host"
              loading="lazy"
              decoding="async"
            />
          </BrowserFrame>
          {/* A room in miniature: the exchange a mock round sounds like, one
              bubble at a time, on a slow loop. Decorative; the steps say it. */}
          <ol aria-hidden="true" className="l-chat">
            <li className="l-bubble" style={{ '--b': 0 } as CSSProperties}>
              <span className="l-avatar bg-sky text-night">I</span>
              Walk me through how you would evict.
            </li>
            <li className="l-bubble l-bubble-you" style={{ '--b': 1 } as CSSProperties}>
              <span className="l-avatar bg-amber text-on-amber">Y</span>
              A dict for lookups, a linked list for order.
            </li>
            <li className="l-bubble l-bubble-sys" style={{ '--b': 2 } as CSSProperties}>
              <span className="l-live" />
              Both in the room, clock at 18:42
            </li>
          </ol>
        </div>
      </div>
    </section>
  )
}
