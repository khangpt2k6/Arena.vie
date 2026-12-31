import { useEffect, useRef } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { Rounds } from '../components/loops/Rounds'
import { Stage } from '../components/loops/Stage'
import { CompanyTagMark } from '../components/companies/CompanyTagMark'
import { COMPANY_TAGS } from '../data/companyTags'
import { LOOPS, loopOf } from '../data/loops'
import type { CompanyLoop } from '../data/loops/types'
import { usePageTitle } from '../hooks/usePageTitle'
import { useProgress } from '../hooks/useProgress'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { playedMs, scoreOf } from '../lib/loops/play'
import { openRun } from '../lib/loops/state'
import type { LoopRun } from '../lib/loops/state'
import { act, useLoops } from '../lib/loops/store'
import { spell } from '../lib/replay/story'
import type { CompanyTag } from '../problems/types'

const nameOf = (company: string) => COMPANY_TAGS[company as CompanyTag]?.name ?? company

function PastRuns({ runs }: { runs: LoopRun[] }) {
  return (
    <section aria-labelledby="runs-title" className="mt-6 border-t border-line pt-6">
      <h2 id="runs-title" className="text-[15px] font-bold text-ink">
        Your runs
      </h2>
      <ul className="-mx-3 mt-1.5">
        {runs.map((run) => {
          const { cleared, of } = scoreOf(run)
          return (
            <li key={run.id} className="flex items-center gap-2 rounded-xl hover:bg-brand-soft">
              <Link to={`?run=${run.id}`} className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-xl px-3 py-2 text-[14.5px] outline-none focus-visible:ring-2 focus-visible:ring-brand">
                <span className="font-semibold text-ink">{new Date(run.startedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}</span>
                <span className="text-muted">
                  {cleared} of {of} cleared in {spell(playedMs(run))}
                </span>
              </Link>
              <button type="button" onClick={() => act({ type: 'forget', id: run.id })} className="press mr-1 h-9 rounded-lg px-3 text-[13px] font-semibold text-muted hover:text-ink">
                Remove
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Loop({ loop }: { loop: CompanyLoop }) {
  const name = nameOf(loop.company)
  const progress = useProgress()
  const state = useLoops()
  const still = useReducedMotion()
  const [params, setParams] = useSearchParams()
  usePageTitle(`${name} interview loop`)

  const open = openRun(state)
  const going = open?.company === loop.company ? open : undefined
  const past = state.runs.filter(({ company, endedAt }) => company === loop.company && endedAt !== undefined)
  const shown = past.find(({ id }) => id === params.get('run'))

  // The run that has just ended opens its debrief.
  const was = useRef(going?.id)
  const ended = was.current && !going ? was.current : undefined
  useEffect(() => {
    was.current = going?.id
    if (ended && past.some(({ id }) => id === ended)) setParams({ run: ended }, { replace: true })
  })

  return (
    <div className="mx-auto max-w-[1160px] px-4 pt-6 pb-24 sm:pt-8">
      <Stage
        loop={loop}
        going={going}
        shown={shown}
        other={open && !going ? nameOf(open.company) : undefined}
        progress={progress}
        onPick={(round) => document.getElementById(`round-${round + 1}`)?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' })}
      />

      {!going && (
        <>
          {past.length > 0 && !shown && <PastRuns runs={past} />}
          <Rounds loop={loop} progress={progress} />
          <footer className="border-t border-line pt-6 text-[13.5px] leading-6 text-muted">
            <h2 className="text-[15px] font-bold text-ink">Where this comes from</h2>
            <ul className="mt-1.5">
              {loop.sources.map(({ label, url }) => (
                <li key={url}>
                  <a href={url} target="_blank" rel="noreferrer" className="font-semibold text-brand-dark hover:underline">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-3 max-w-[70ch]">
              Put together from public reports and pages, so your loop can differ. The problems are our own, close to what candidates describe. Arena is not affiliated with {name}.
            </p>
          </footer>
        </>
      )}

      <nav aria-label="Other loops" className="mt-8 flex flex-wrap items-center gap-2">
        <Link to="/loops" className="btn-outline press h-9 px-4 text-[13.5px]">
          All loops
        </Link>
        {LOOPS.filter(({ company }) => company !== loop.company).map(({ company }) => (
          <Link key={company} to={`/loop/${company}`} className="press grid h-9 w-9 place-items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-brand" aria-label={nameOf(company)} title={nameOf(company)}>
            <CompanyTagMark id={company} size={30} />
          </Link>
        ))}
      </nav>
    </div>
  )
}

/** `/loop/:company`: one company's interview, round by round, to practice or to play through. */
export default function LoopPage() {
  const { company = '' } = useParams()
  const loop = loopOf(company)
  if (!loop) return <Navigate to="/loops" replace />
  return <Loop key={company} loop={loop} />
}
