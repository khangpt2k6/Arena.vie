import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { VIP_OPEN_TO_ALL, VIP_PRICE } from '../../lib/vipInfo'
import { Plus } from './icons'
import { reveal } from './motion'

/*
 * Native details and summary: keyboard and screen reader behaviour for free,
 * and every answer is in the page for search and for find in page.
 *
 * The account answer is deliberately exact. A guest reads, runs and submits
 * (GUESTS_CAN_CODE in src/lib/access.ts) and joins a room. Progress on a
 * second device, hosting a room and the live model take a session.
 */
const QUESTIONS = [
  {
    q: 'What is an AI-assisted coding interview?',
    a: 'A coding interview where you may use an AI assistant. Interviewers evaluate how you use it, not only whether the code works.',
  },
  {
    q: 'Will the agent solve the problem for me?',
    a: 'It can write much of the code. Every write is a diff you accept, and the scorecard penalizes accepting changes unread.',
  },
  {
    q: 'Which model runs the assistant?',
    a: 'OpenAI models by default. You can also use your own key, which stays in your browser.',
  },
  {
    q: 'Is Arena.vie free?',
    a: VIP_OPEN_TO_ALL
      ? `Yes, everything is free right now. When VIP starts, mock interview rooms, every algorithms problem and 10 classic OOP problems stay free, and the rest is one payment of ${VIP_PRICE}.`
      : `Mock interview rooms, every algorithms problem and 10 classic OOP problems are free. VIP adds the rest for one payment of ${VIP_PRICE}.`,
  },
  {
    q: 'Do I need to install anything?',
    a: 'No. Python runs in your browser on Pyodide, a one-time download of about 10 MB.',
  },
  {
    q: 'Do I need an account?',
    a: 'No account needed to read, run or submit, or to join a mock interview. Sign in to save progress across devices, to host a room and to use a live AI model.',
  },
]

export function Faq() {
  return (
    <section aria-labelledby="faq-title" className="l-section">
      <div className="l-wrap grid gap-12 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-20">
        <div ref={reveal} data-reveal className="lg:sticky lg:top-28 lg:self-start">
          <h2 id="faq-title" className="l-h2">
            Frequently asked questions
          </h2>
          <p className="l-lede">For anything else, ask Owl in the corner of this page.</p>
          <Link to="/problems" className="l-outline mt-9">
            Browse problems
          </Link>
        </div>

        <div className="l-faq">
          {QUESTIONS.map((item, index) => (
            <details key={item.q} ref={reveal} data-reveal style={{ '--i': index } as CSSProperties}>
              <summary>
                {item.q}
                <span className="l-faq-icon">
                  <Plus />
                </span>
              </summary>
              <div className="l-faq-answer">{item.a}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
