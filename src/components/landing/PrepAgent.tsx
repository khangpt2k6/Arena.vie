import type { CSSProperties } from 'react'
import { track } from '../../lib/analytics'
import { Owl } from '../Owl'
import { Check } from './icons'
import { reveal } from './motion'
import { openOwl } from './owlBus'
import { SplitWords } from './SplitWords'

const ABILITIES = [
  {
    title: 'Hints in steps, not answers',
    body: 'A question to think about, then the key idea, then pseudocode. The full solution only when you ask for it.',
  },
  {
    title: 'Reads your draft',
    body: 'On a problem page it sees the statement, the levels you have unlocked and your code, and points at the exact line that is wrong.',
  },
  {
    title: 'Plans from the real catalog',
    body: 'Ask for a two week plan or three medium problems and every link it gives you opens a problem that exists.',
  },
  {
    title: 'English or Vietnamese',
    body: 'It answers in the language you write in.',
  },
]

/** Questions that open the welcome chat with that message already sent. */
const PROMPTS = [
  'How do AI-assisted coding rounds work?',
  'Draw the agent loop as a diagram',
  'Make me a Big-O cheat sheet image',
  'Show me a video of a system design round',
]

/**
 * Owl, the prep agent: what it can do, and a way to ask it something right
 * here. The prompts open the landing page's welcome chat (WelcomeBot) rather
 * than linking away, so a visitor gets an answer without leaving the page.
 */
export function PrepAgent() {
  return (
    <section id="agent" aria-labelledby="agent-title" className="scroll-mt-20 py-20 sm:py-28">
      <div className="mx-auto grid max-w-[1200px] items-start gap-12 px-4 sm:px-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-16">
        <div ref={reveal} data-reveal>
          <p className="l-eyebrow l-kicker">Your prep agent</p>
          <h2 id="agent-title" className="l-display mt-3 text-[38px] text-ink sm:text-[52px]">
            <SplitWords text="Meet Owl. It coaches, it does not cheat." />
          </h2>
          <p className="mt-5 max-w-[580px] text-[17px] leading-[1.65] text-ink-soft">
            Owl sits in the corner of every page of the app. It runs on the same pipeline as the AI round with its own
            instructions, and it is built to make you better at the round, not to do it for you.
          </p>

          <ul className="mt-9 grid gap-5 sm:grid-cols-2">
            {ABILITIES.map((ability, index) => (
              <li key={ability.title} ref={reveal} data-reveal style={{ '--i': index } as CSSProperties} className="flex gap-3">
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[var(--l-accent-soft)] text-[var(--l-accent)]">
                  <Check className="h-3 w-3" />
                </span>
                <span>
                  <span className="block text-[15.5px] font-bold text-ink">{ability.title}</span>
                  <span className="mt-1 block text-[14.5px] leading-[1.6] text-ink-soft">{ability.body}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div ref={reveal} data-reveal data-live="" className="l-card p-6 sm:p-7 [--i:2]">
          <div className="flex items-center gap-3">
            <span className="coach-avatar">
              <Owl mood="idea" size={34} motion="none" className="max-w-none" />
            </span>
            <div className="min-w-0">
              <p className="text-[15px] font-bold text-ink">Owl</p>
              <p className="flex items-center gap-1.5 text-[12px] text-muted">
                <span aria-hidden="true" className="l-online" />
                Prep agent, online
              </p>
            </div>
          </div>

          <ol aria-label="An example exchange" className="mt-5 grid gap-2.5 text-[13.5px] leading-[1.55]">
            <li className="l-owl-you">I'm stuck on stage 2. Can you just give me the fix?</li>
            <li className="l-owl-bot">
              First, one question: the README says promos round half up. What does <code>round(4612.5)</code> give
              you in Python?
            </li>
            <li className="l-owl-you">4612... oh, banker's rounding.</li>
            <li className="l-owl-bot">
              That's it. <code>money.py</code> already has a helper for this. Find it before you write a new one.
            </li>
          </ol>

          <p className="mt-6 text-[12px] font-semibold uppercase tracking-[0.08em] text-muted">Ask it now</p>
          <div className="mt-2.5 grid gap-2">
            {PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                className="coach-starter text-left"
                onClick={() => {
                  track('landing_cta', { cta: 'owl_prompt' })
                  openOwl(prompt)
                }}
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
