import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { Owl } from '../Owl'
import { NOT_AFFILIATED } from './copy'
import { VIP_PRICE } from '../../lib/vipInfo'
import { ArrowRight, Plus } from './icons'
import { magnet, reveal } from './motion'
import { SplitWords } from './SplitWords'

/*
 * Native details and summary: keyboard and screen reader behaviour for free,
 * and every answer is in the page for search and for find in page.
 *
 * The account answer is deliberately exact. With Supabase configured, the
 * editor and the judge sit behind a free sign in (ProblemPage and
 * CodebasePage lock on `isSupabaseConfigured && !session`), while reading a
 * free problem and joining a room as a guest do not. Everything outside the
 * free set (src/lib/access.ts) needs VIP.
 */
const QUESTIONS = [
  {
    q: 'Is it free?',
    a: `To start, yes. The mock interview rooms, every algorithms problem and 10 classic OOP problems are free. VIP opens everything else (the other OOP and simulation problems, integration, debugging, system design and AI coding rounds, company tags and the companies list) for ${VIP_PRICE}, paid once. The admin can also grant access.`,
  },
  {
    q: 'Do I need to install anything?',
    a: 'No. Python runs on Pyodide, about 10 MB that your browser downloads once and caches. JavaScript runs in a fresh web worker for every run. A recent desktop browser is all you need.',
  },
  {
    q: 'Which languages can I use?',
    a: 'Python and JavaScript. Each problem ships the languages its round uses: every algorithms problem comes in both, the JavaScript track is JavaScript only, and the simulations, OOP drills and codebase rounds are Python. Java and C++ are not supported yet.',
  },
  {
    q: 'Are these real interview questions?',
    a: `They follow the formats and patterns candidates describe in public interview reports. A problem tagged with a company says which report it is based on. ${NOT_AFFILIATED}`,
  },
  {
    q: 'Do I need an account?',
    a: 'Not to look around. You can read the free problems and join a mock interview as a guest without one. Running and submitting code takes a free sign in, which also syncs your progress across machines, and VIP is tied to that account.',
  },
]

export function Faq() {
  return (
    <section aria-labelledby="faq-title" className="relative overflow-hidden py-20 sm:py-28">
      {/* The arena's step lines, faint, behind the heading. */}
      <div aria-hidden="true" className="l-rings -left-40 top-6 sm:-left-24" />
      <div className="relative mx-auto grid max-w-[1200px] gap-12 px-4 sm:px-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-16">
        <div ref={reveal} data-reveal>
          <Owl mood="thinking" size={88} motion="idle" alt="" className="mb-4 -ml-1" />
          <p className="l-eyebrow l-kicker">Questions</p>
          <h2 id="faq-title" className="l-display mt-3 text-[38px] text-ink sm:text-[52px]">
            <SplitWords text="Before you step in." />
          </h2>
          <p className="mt-5 max-w-[380px] text-[16px] leading-[1.65] text-ink-soft">
            The quickest answer to most of these is a problem. It takes one click and no install.
          </p>
          <Link ref={magnet} to="/problems" className="l-cta mt-7">
            Open the problem list
            <ArrowRight />
          </Link>
        </div>

        <div className="l-faq">
          {QUESTIONS.map((item, index) => (
            <details key={item.q} ref={reveal} data-reveal style={{ '--i': index } as CSSProperties} className="l-card">
              <summary>
                {item.q}
                <span className="l-faq-icon grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line-strong text-ink-soft">
                  <Plus />
                </span>
              </summary>
              <div className="pb-6 pl-[1.35rem] pr-14 text-[15.5px] leading-[1.7] text-ink-soft">{item.a}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
