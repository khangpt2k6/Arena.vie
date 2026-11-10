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
    q: 'What is an AI-assisted coding interview?',
    a: `A coding round where you may use an AI assistant while you work, usually in a small repository with a spec and tests. Companies such as Meta, Canva and Rippling have started running them, and some Microsoft teams do too. They grade how you use the assistant as well as whether the code works: what you ask it, what you accept, and whether you verify. Ask your recruiter whether your loop allows it. ${NOT_AFFILIATED}`,
  },
  {
    q: 'Will the agent just solve it for me?',
    a: 'It can do a lot of the typing, which is the point: so can the one in the real round. Every file it writes waits as a diff for you to accept, it is told not to edit the tests, and the scorecard marks you down for pasting the whole task or accepting changes unread. Owl, the prep agent, gives hints in steps and only writes a full solution when you ask for one.',
  },
  {
    q: 'Which model runs the assistant?',
    a: 'By default a fast OpenAI model for chat, the agent and Owl, and a reasoning model for the scorecard, with a fallback for each. You can also bring your own key for any OpenAI-compatible endpoint. It stays in your browser and is sent only to the endpoint you typed.',
  },
  {
    q: 'Is it free?',
    a: `To start, yes. The mock interview rooms, every algorithms problem and 10 classic OOP problems are free. VIP opens everything else (the AI rounds and the scorecard, Owl in the app, the other OOP and simulation problems, integration, debugging and system design, company tags and the companies list) for ${VIP_PRICE}, paid once. The admin can also grant access.`,
  },
  {
    q: 'Do I need to install anything?',
    a: 'No. Python runs on Pyodide, about 10 MB that your browser downloads once and caches, and the AI rounds run real pytest on it. JavaScript runs in a fresh web worker for every run. A recent desktop browser is all you need.',
  },
  {
    q: 'Do I need an account?',
    a: 'Not to look around or to chat with Owl on this page. You can read the free problems and join a mock interview as a guest without one. Running and submitting code takes a free sign in, which also syncs your progress across machines, and VIP is tied to that account.',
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
            Something else? Owl answers in the corner of this page, in English or Vietnamese.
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
