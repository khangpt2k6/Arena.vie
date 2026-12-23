import type { CSSProperties } from 'react'
import { track } from '../../lib/analytics'
import { Owl } from '../Owl'
import { Check } from './icons'
import { reveal } from './motion'
import { openOwl } from './owlBus'

const ABILITIES = [
  {
    title: 'Stepped hints, not answers',
    body: 'A question, then the key idea, then pseudocode.',
  },
  {
    title: 'Reviews your draft',
    body: 'Sees the statement and your code, and points to the wrong line.',
  },
  {
    title: 'Preparation plans',
    body: 'Every link opens a problem in the catalog.',
  },
  {
    title: 'English or Vietnamese',
    body: 'Answers in the language you write in.',
  },
]

/** Questions that open the welcome chat with that message already sent. */
const PROMPTS = [
  'How do AI-assisted interviews work?',
  'Draw the agent loop',
  'Make a Big-O cheat sheet',
  'Show a system design video',
]

/**
 * Owl, the prep agent: what it can do, and a way to ask it something right
 * here. The prompts open the landing page's welcome chat (WelcomeBot) rather
 * than linking away, so a visitor gets an answer without leaving the page.
 */
export function PrepAgent() {
  return (
    <section id="agent" aria-labelledby="agent-title" className="l-section">
      <div className="l-wrap grid items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-20">
        <div ref={reveal} data-reveal>
          <p className="l-eyebrow l-kicker">AI prep assistant</p>
          <h2 id="agent-title" className="l-h2 mt-3">
            Meet Owl, your AI prep assistant
          </h2>
          <p className="l-lede mt-5">
            Owl coaches on every page of the app: hints first, the full solution only on request.
          </p>

          <ul className="mt-10 grid gap-x-8 gap-y-6 sm:grid-cols-2">
            {ABILITIES.map((ability, index) => (
              <li key={ability.title} ref={reveal} data-reveal style={{ '--i': index } as CSSProperties} className="flex gap-3">
                <span className="l-check">
                  <Check className="h-3 w-3" />
                </span>
                <span>
                  <span className="block text-[16px] font-semibold text-ink">{ability.title}</span>
                  <span className="mt-1 block text-[15px] leading-[1.6] text-ink-soft">{ability.body}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div ref={reveal} data-reveal className="l-card l-tilt p-6 sm:p-7 [--i:1] lg:order-first">
          <div className="flex items-center gap-3">
            <span className="coach-avatar">
              <Owl mood="idea" size={34} motion="none" className="max-w-none" />
            </span>
            <div className="min-w-0">
              <p className="text-[15px] font-semibold text-ink">Owl</p>
              <p className="flex items-center gap-1.5 text-[13px] text-muted">
                <span aria-hidden="true" className="l-online" />
                Online
              </p>
            </div>
          </div>

          <ol aria-label="An example exchange" className="mt-5 grid gap-2.5 text-[14px] leading-[1.55]">
            <li className="l-owl-you">Stuck on stage 2. Can you give me the fix?</li>
            <li className="l-owl-bot">
              The README says half up. What does <code>round(4612.5)</code> return in Python?
            </li>
            <li className="l-owl-you">4612... oh, banker's rounding.</li>
            <li className="l-owl-bot">
              Correct. <code>money.py</code> already has a helper for that.
            </li>
          </ol>

          <p className="mt-6 text-[13px] font-semibold text-muted">Ask Owl</p>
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
