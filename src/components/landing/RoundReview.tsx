import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { track } from '../../lib/analytics'
import { Lamps } from '../dashboard/Lamps'
import { MARKS, MarkBadge } from '../replay/marks'
import { ArrowRight } from './icons'
import { ridge, SKY } from './led/ridge'
import { PITCH } from './led/matrix'
import { reveal, useInView } from './motion'
import { SAMPLE_REVIEW } from './sampleReview.gen'
import './roundReview.css'

const { before, headline, moves, score, total } = SAMPLE_REVIEW

const letIn = (mark: string) => mark === 'mistake' || mark === 'blunder'
const RUNGS = moves.map(({ passed }, i) => ({ passed, failing: moves.slice(0, i + 1).filter((move) => letIn(move.mark)).length }))
const LAST = moves.length - 1
/** Where it comes to rest: the first bug that got through. */
const REST = moves.findIndex((move) => letIn(move.mark))

/**
 * What the site does that a transcript cannot: the sample round, played back
 * call by call, with the tests after each one. The numbers are the real
 * review's (scripts/gen_sample_round.ts), and the button opens it.
 *
 * It plays once and then rests on the first bug that got in. Pointing at a
 * call, tabbing to it or tapping it shows that one instead.
 */
export function RoundReview() {
  const board = useRef<HTMLDivElement>(null)
  const seen = useInView(board, 0.45)
  const still = useReducedMotion()
  // One past the last call is the picture at rest.
  const [step, setStep] = useState(-1)
  const [picked, setPicked] = useState<number | null>(null)
  const [kept, setKept] = useState(false)

  const played = still ? LAST + 1 : step
  const at = picked ?? (played < 0 || played > LAST ? REST : played)
  const now = useRef({ played, picked: at })
  now.current = { played: Math.min(played, LAST), picked: played < 0 ? -1 : at }
  const [scene] = useState(() => [false, true].map((resting) => ridge(RUNGS, before, total, now, resting)))

  useEffect(() => {
    if (!seen || still || picked !== null || step > LAST) return
    const timer = setTimeout(() => setStep(step + 1), step < 0 ? 1100 : step === LAST ? 2600 : 1900)
    return () => clearTimeout(timer)
  }, [picked, seen, step, still])

  const pick = (index: number, keep = false) => {
    setPicked(index)
    setKept(keep)
    setStep((current) => Math.max(current, index))
  }
  const release = () => {
    if (!kept) setPicked(null)
  }

  const move = moves[at]

  return (
    <section id="review" aria-labelledby="review-title" className="l-section l-deep l-review marks-night">
      <div className="l-wrap">
        <div className="l-review-head">
          <div ref={reveal} data-reveal>
            <h2 id="review-title" className="l-h2">
              See which merge let the bug in
            </h2>
            <p className="l-lede">After a round, every accept and every reject is checked by running the tests both ways.</p>
          </div>
          <p ref={reveal} data-reveal className="l-review-score [--i:1]">
            <b>{score}</b>
            <span>
              Judgment
              <small>{headline}</small>
            </span>
          </p>
        </div>

        <div
          ref={board}
          className="l-review-board"
          style={{ '--rows': total + SKY, '--pitch': `${PITCH}px` } as CSSProperties}
          onPointerLeave={(event) => event.pointerType === 'mouse' && release()}
        >
          <Lamps key={still ? at : 'live'} scene={scene[still ? 1 : 0]} live={seen} />
          <p className="l-review-legend">
            <b>{total} tests</b>
            <span>Passing</span>
            <span data-ink="amber">Failing because of a merged bug</span>
          </p>
          <ol>
            {moves.map(({ file, mark, merged, story }, i) => (
              <li key={i} data-up={i <= played} data-picked={i === at} style={{ '--rung': RUNGS[i].passed + RUNGS[i].failing } as CSSProperties}>
                <button
                  type="button"
                  aria-label={`${file}, ${merged ? 'accepted' : 'rejected'}. ${MARKS[mark].label}. ${story}`}
                  aria-pressed={i === at}
                  onPointerEnter={(event) => event.pointerType === 'mouse' && pick(i)}
                  onFocus={(event) => event.target.matches(':focus-visible') && pick(i)}
                  onBlur={release}
                  onClick={() => pick(i, true)}
                >
                  <span className="l-review-mark">
                    <MarkBadge mark={mark} hollow={!merged} size={26} />
                  </span>
                </button>
                <span aria-hidden="true" className="l-review-file">
                  {file}
                </span>
              </li>
            ))}
          </ol>
        </div>

        <div className="l-review-foot">
          <div aria-hidden="true" className="l-review-card">
            <MarkBadge mark={move.mark} hollow={!move.merged} size={40} />
            <div key={at}>
              <p className="l-review-what">
                {MARKS[move.mark].label}
                <span>
                  {move.merged ? 'Accepted' : 'Rejected'} at {move.at}, {move.file}
                </span>
              </p>
              <p>{move.story}</p>
              {move.line && <code>{move.line}</code>}
            </div>
          </div>
          <div className="l-review-go">
            <Link to="/replay/sample" className="l-cta" onClick={() => track('landing_cta', { cta: 'sample_review' })}>
              Open the full review
              <ArrowRight />
            </Link>
            <p className="l-fineprint">A scripted sample. Your rounds are graded the same way.</p>
          </div>
        </div>
      </div>
    </section>
  )
}
