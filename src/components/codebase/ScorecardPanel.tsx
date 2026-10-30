import { useState } from 'react'
import { aiReadiness, completeAssist, loadAiSettings } from '../../lib/ai/assistant'
import type { AssistRequest } from '../../lib/ai/assistant'
import { DIMENSIONS, loadScorecards, parseScorecard, saveScorecard } from '../../lib/ai/grade'
import type { Scorecard } from '../../lib/ai/grade'
import type { JudgeResult } from '../../lib/judge'

function tone(score: number): string {
  return score >= 75 ? 'text-easy' : score >= 55 ? 'text-medium' : 'text-hard'
}

function barTone(score: number): string {
  return score >= 3 ? 'bg-easy' : score === 2 ? 'bg-medium' : 'bg-hard'
}

function Card({ card }: { card: Scorecard }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <div className={`font-mono text-[40px] leading-none font-bold ${tone(card.score)}`}>{card.score}</div>
        <div className="min-w-0">
          <div className={`text-[14px] font-bold ${tone(card.score)}`}>{card.verdict}</div>
          <div className="text-[11.5px] text-muted">
            {card.tests.passed}/{card.tests.total} hidden tests, scored {new Date(card.at).toLocaleString()}
          </div>
        </div>
      </div>
      {card.summary && <p className="text-[13px] leading-[1.55] text-ink-soft">{card.summary}</p>}
      <div className="flex flex-col gap-2.5">
        {card.dimensions.map((entry) => (
          <div key={entry.key}>
            <div className="mb-1 flex items-center gap-2 text-[12px]">
              <span className="font-semibold text-ink">{DIMENSIONS[entry.key].label}</span>
              <span className="ml-auto font-mono text-muted">{entry.score}/4</span>
            </div>
            <div className="flex gap-1" aria-hidden>
              {[1, 2, 3, 4].map((step) => (
                <span key={step} className={`h-1.5 flex-1 rounded-full ${step <= entry.score ? barTone(entry.score) : 'bg-surface-alt'}`} />
              ))}
            </div>
            {entry.evidence && <p className="mt-1 text-[12px] leading-[1.5] text-muted">{entry.evidence}</p>}
          </div>
        ))}
      </div>
      {card.strengths.length > 0 && (
        <div>
          <h3 className="mb-1 text-[11.5px] font-bold uppercase tracking-[0.06em] text-easy">Went well</h3>
          <ul className="flex flex-col gap-1 text-[12.5px] leading-[1.5] text-ink-soft">
            {card.strengths.map((line) => (
              <li key={line}>- {line}</li>
            ))}
          </ul>
        </div>
      )}
      {card.improvements.length > 0 && (
        <div>
          <h3 className="mb-1 text-[11.5px] font-bold uppercase tracking-[0.06em] text-medium">Do next time</h3>
          <ul className="flex flex-col gap-1 text-[12.5px] leading-[1.5] text-ink-soft">
            {card.improvements.map((line) => (
              <li key={line}>- {line}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

/**
 * The AI scorecard: an interviewer's read of the round after a submission,
 * scored on correctness, code quality, problem solving, verification and (in
 * AI-assisted rounds) how the assistant was used.
 */
export function ScorecardPanel({
  slug,
  assisted,
  signedIn,
  result,
  build,
}: {
  slug: string
  assisted: boolean
  signedIn: boolean
  /** The latest submission this sitting. Scoring needs one. */
  result: JudgeResult | null
  build: (result: JudgeResult) => AssistRequest
}) {
  const [cards, setCards] = useState<Scorecard[]>(() => loadScorecards(slug))
  const [scoring, setScoring] = useState(false)
  const [error, setError] = useState('')
  const settings = loadAiSettings()
  const blocked = aiReadiness(settings, signedIn)

  const score = async () => {
    if (!result || scoring || blocked) return
    setScoring(true)
    setError('')
    try {
      const answer = await completeAssist(build(result), settings)
      const parsed = parseScorecard(answer.content, assisted)
      if (!parsed) throw new Error('The model did not send back a scorecard. Try again.')
      setCards(saveScorecard(slug, { ...parsed, at: Date.now(), model: answer.model, tests: { passed: result.passed, total: result.total } }))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setScoring(false)
    }
  }

  const [latest, ...earlier] = cards
  return (
    <div className="h-full overflow-y-auto px-5 py-4">
      <div className="mx-auto flex max-w-2xl flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <p className="min-w-0 flex-1 text-[12.5px] leading-[1.5] text-muted">
            {result
              ? 'An interviewer style read of your round: the hidden tests, your diff, how you verified it' + (assisted ? ', and how you used the assistant.' : '.')
              : 'Submit first. The score reads your hidden test results, so it needs a submission from this sitting.'}
          </p>
          <button
            type="button"
            onClick={() => void score()}
            disabled={!result || scoring || Boolean(blocked)}
            className="btn-amber press h-8 px-3 text-[12px]"
            title={blocked ?? undefined}
          >
            {scoring ? 'Scoring...' : latest ? 'Score again' : 'Score my round'}
          </button>
        </div>
        {blocked && result && <p className="text-[12px] text-muted">{blocked}</p>}
        {error && (
          <p role="alert" className="rounded-lg border border-hard/30 bg-hard/5 px-3 py-2 text-[12.5px] text-hard">
            {error}
          </p>
        )}
        {latest && <Card card={latest} />}
        {earlier.length > 0 && (
          <div className="border-t border-line pt-3">
            <h3 className="mb-1.5 text-[11.5px] font-bold uppercase tracking-[0.06em] text-muted">Earlier scores</h3>
            <div className="flex flex-wrap gap-1.5">
              {earlier.map((card) => (
                <span key={card.at} className="rounded-full border border-line px-2 py-0.5 font-mono text-[11px] text-ink-soft" title={card.verdict}>
                  {card.score} <span className="text-muted">{new Date(card.at).toLocaleDateString()}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
