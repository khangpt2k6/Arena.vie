import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { aiReadiness, completeAssist, loadAiSettings } from '../../lib/ai/assistant'
import { DIMENSIONS, DIMENSION_KEYS, gradeRequest, loadScorecards, measure, parseReading, saveScorecard, scorecardOf } from '../../lib/ai/grade'
import type { DimensionKey, DimensionScore, Scorecard, Submission } from '../../lib/ai/grade'
import type { CallVerdict } from '../../lib/replay/verdict'
import type { Problem } from '../../problems/types'
import { Thinking } from '../ai/Thinking'
import { Coded } from '../replay/Coded'

function tone(score: number): string {
  return score >= 75 ? 'text-easy' : score >= 55 ? 'text-medium' : 'text-hard'
}

function barTone(score: number): string {
  return score >= 3 ? 'bg-easy' : score === 2 ? 'bg-medium' : 'bg-hard'
}

function Bar({ dimension, scored, children }: { dimension: DimensionKey; scored?: DimensionScore; children?: ReactNode }) {
  const { label, by } = DIMENSIONS[dimension]
  return (
    <li>
      <div className="mb-1 flex items-baseline gap-2 text-[12px]">
        <span className="font-semibold text-ink">{label}</span>
        <span className="text-[11px] text-muted">from {by}</span>
        <span className="ml-auto font-mono text-muted">{scored ? `${scored.score}/4` : ''}</span>
      </div>
      <div className="flex gap-1" aria-hidden>
        {[1, 2, 3, 4].map((step) => (
          <span key={step} className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${scored && step <= scored.score ? barTone(scored.score) : 'bg-surface-alt'}`} />
        ))}
      </div>
      <p className="mt-1 text-[12px] leading-[1.5] text-muted">{scored?.evidence ? <Coded text={scored.evidence} /> : children}</p>
    </li>
  )
}

function Notes({ title, tone: colour, notes }: { title: string; tone: string; notes: string[] }) {
  if (!notes.length) return null
  return (
    <div>
      <h3 className={`mb-1 text-[12px] font-bold ${colour}`}>{title}</h3>
      <ul className="flex list-disc flex-col gap-1 pl-4 text-[12.5px] leading-[1.5] text-ink-soft marker:text-line-strong">
        {notes.map((note) => (
          <li key={note}>
            <Coded text={note} />
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * The scorecard after a submission. What the tests and the recording can say
 * is there at once and needs no key. A model is only asked to read the code.
 */
export function ScorecardPanel({
  problem,
  submission,
  calls,
  spentMs,
  signedIn,
}: {
  problem: Problem
  /** The last submit of this sitting. */
  submission: Submission | null
  calls: CallVerdict[] | 'grading' | null
  spentMs: number
  signedIn: boolean
}) {
  const assisted = problem.category === 'ai'
  const [cards, setCards] = useState<Scorecard[]>(() => loadScorecards(problem.slug))
  const [reading, setReading] = useState(false)
  const [error, setError] = useState('')
  const settings = loadAiSettings()
  const blocked = aiReadiness(settings, signedIn)

  const grading = calls === 'grading'
  const graded = grading ? null : calls
  const measured = useMemo(() => (submission ? measure(submission, assisted ? graded : null) : []), [assisted, graded, submission])
  // The card for what is on screen: this submission's, or without one the last there is.
  const card = submission ? cards.find((entry) => entry.of === submission.id) : cards[0]
  const earlier = cards.filter((entry) => entry !== card)

  const read = async () => {
    if (!submission || reading || grading || blocked) return
    setReading(true)
    setError('')
    try {
      const request = gradeRequest({
        problem: problem.title,
        starter: problem.workspace!.files,
        submission,
        calls: graded ?? [],
        spentMs,
        budgetMinutes: problem.budgetMinutes,
        assisted,
      })
      const answer = await completeAssist(request, settings)
      const found = parseReading(answer.content, request)
      if (!found) throw new Error('The model did not send back a scorecard. Try again.')
      setCards(saveScorecard(problem.slug, scorecardOf(submission, measured, found, answer.model)))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setReading(false)
    }
  }

  if (!submission && !card) {
    return <p className="px-5 py-4 text-[13px] text-muted">Submit to see how the round went.</p>
  }

  const keys = DIMENSION_KEYS.filter((key) => (card ? card.dimensions.some((entry) => entry.key === key) : key !== 'ai_use' || assisted))
  const waiting = (key: DimensionKey) => {
    if (key === 'ai_use') return grading ? 'Checking every call against the tests...' : 'You merged and turned down nothing, so there is nothing to score.'
    if (key === 'verification') return 'You submitted without a change, so there was nothing to check.'
    if (reading) return settings.mode === 'local' ? <Thinking local /> : 'Reading your code...'
    return 'Not read yet.'
  }

  return (
    <div className="h-full overflow-y-auto px-5 py-4">
      <div className="mx-auto flex max-w-2xl flex-col gap-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {card ? (
            <>
              <div className={`font-mono text-[40px] leading-none font-bold ${tone(card.score)}`}>{card.score}</div>
              <div className="min-w-0 flex-1">
                <div className={`text-[14px] font-bold ${tone(card.score)}`}>{card.verdict}</div>
                <div className="text-[11.5px] text-muted">
                  {card.tests.passed} of {card.tests.total} tests, scored {new Date(card.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                </div>
              </div>
            </>
          ) : (
            <p className="min-w-0 flex-1 text-[13px] leading-[1.5] text-ink-soft">
              {measured.length} of {keys.length} scored, with no model involved. The rest takes one to read your code.
            </p>
          )}
          {submission && (
            <button type="button" onClick={() => void read()} disabled={reading || grading || Boolean(blocked)} className="btn-amber press h-8 px-3 text-[12px]">
              {reading ? 'Reading...' : card ? 'Read it again' : 'Read my code'}
            </button>
          )}
        </div>
        {submission && blocked && <p className="text-[12px] text-muted">{blocked}</p>}
        {error && (
          <p role="alert" className="rounded-lg border border-hard/30 bg-hard/5 px-3 py-2 text-[12.5px] text-hard">
            {error}
          </p>
        )}
        {card?.capped && <p className="text-[12.5px] text-ink-soft">{card.capped}</p>}
        {card?.summary && (
          <p className="text-[13px] leading-[1.55] text-ink-soft">
            <Coded text={card.summary} />
          </p>
        )}
        <ul className="flex flex-col gap-3">
          {keys.map((key) => (
            <Bar key={key} dimension={key} scored={(card?.dimensions ?? measured).find((entry) => entry.key === key)}>
              {waiting(key)}
            </Bar>
          ))}
        </ul>
        {assisted && submission?.replay && (
          <Link to={`/replay/${submission.replay.id}`} className="text-[12.5px] font-semibold text-brand-dark hover:underline">
            See every call, move by move
          </Link>
        )}
        {card && <Notes title="Went well" tone="text-easy" notes={card.strengths} />}
        {card && <Notes title="Do next time" tone="text-medium" notes={card.improvements} />}
        {earlier.length > 0 && (
          <div className="border-t border-line pt-3">
            <h3 className="mb-1.5 text-[12px] font-bold text-muted">Earlier scores</h3>
            <div className="flex flex-wrap gap-1.5">
              {earlier.map((entry) => (
                <span key={entry.at} className="rounded-full border border-line px-2 py-0.5 font-mono text-[11px] text-ink-soft" title={entry.verdict}>
                  {entry.score} <span className="text-muted">{new Date(entry.at).toLocaleDateString()}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
