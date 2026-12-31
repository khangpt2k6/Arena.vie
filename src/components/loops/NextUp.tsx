import { useState } from 'react'
import { Link } from 'react-router-dom'
import { COMPANY_TAGS } from '../../data/companyTags'
import { loopOf } from '../../data/loops'
import { useProgress } from '../../hooks/useProgress'
import { nextUp, standing } from '../../lib/loops/play'
import { ahead, dayOf, isInRound, openRun, roundAt } from '../../lib/loops/state'
import { useLoops } from '../../lib/loops/store'
import { getCard } from '../../problems/catalog'
import type { CompanyTag } from '../../problems/types'
import { CompanyTagMark } from '../companies/CompanyTagMark'

const LINK = 'btn-brand press h-9 shrink-0 px-4 text-[13.5px]'

/** What NextInterview.tsx shows. A module of its own, because it needs every loop's data. */
export default function NextUp() {
  const state = useLoops()
  const progress = useProgress()
  const [today] = useState(() => dayOf(new Date()))
  const run = openRun(state)
  if (run && !isInRound(run) && loopOf(run.company)) {
    const company = run.company as CompanyTag
    const at = roundAt(run)
    return (
      <Line company={company} to={`/loop/${company}`} text={`Your ${COMPANY_TAGS[company].name} loop`} detail={`Round ${at + 1} of ${run.rounds.length} is next: ${run.rounds[at].name}`}>
        <Link to={`/loop/${company}`} className={LINK}>
          Go on
        </Link>
      </Line>
    )
  }

  const next = ahead(state, today).find(({ company }) => loopOf(company))
  const loop = next && loopOf(next.company)
  if (!next || !loop) return null
  const name = COMPANY_TAGS[loop.company].name
  const totals = standing(loop, progress).reduce((sum, { solved, of }) => ({ solved: sum.solved + solved, of: sum.of + of }), { solved: 0, of: 0 })
  const up = nextUp(loop, progress)
  const when = next.days === 0 ? `${name} is today` : next.days === 1 ? `${name} is tomorrow` : `${name} in ${next.days} days`
  // Before the first solve every round is as thin as the next, so there is nothing to compare.
  const detail = !totals.solved
    ? `${totals.of} problems in its loop`
    : `${totals.solved} of ${totals.of} solved${up ? `, fewest in ${loop.rounds[up.round].name}` : ''}`
  return (
    <Line company={loop.company} to={`/loop/${loop.company}`} text={when} detail={detail}>
      {up && (
        <Link to={`/problem/${up.slug}`} className={`${LINK} min-w-0`}>
          <span className="truncate">Next: {getCard(up.slug)?.title}</span>
        </Link>
      )}
    </Line>
  )
}

function Line({ company, to, text, detail, children }: { company: CompanyTag; to: string; text: string; detail: string; children: React.ReactNode }) {
  return (
    <section aria-label="Your next interview" className="card animate-fade-up mb-4 flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3">
      <CompanyTagMark id={company} size={32} />
      <p className="min-w-0 flex-1 basis-56">
        <Link to={to} className="block truncate text-[15px] font-bold text-ink hover:underline">
          {text}
        </Link>
        <span className="block truncate text-[13px] text-muted">{detail}</span>
      </p>
      {children}
    </section>
  )
}
